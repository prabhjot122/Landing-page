/* ============================================================
   LAWVRIKSH — HERO WALKTHROUGH CONTROLLER
   Self-contained, offline, on-rails. Auto-plays a 6-beat product
   tour with a visible software cursor; hands control to the visitor
   on hover/click/type, then resumes after idle. Respects
   prefers-reduced-motion (static final state of each beat, manual
   controls still work). No external deps; never throws.
   ============================================================ */
(function () {
  "use strict";

  var root = document.getElementById("wtDemo");
  if (!root) return;

  var stage      = document.getElementById("wtStage");
  var cursor     = document.getElementById("wtCursor");
  var screenName = document.getElementById("wtScreen");
  var caption    = document.getElementById("wtCaption");
  var prog       = document.getElementById("wtProg");
  var playBtn    = document.getElementById("wtPlay");
  var prevBtn    = document.getElementById("wtPrev");
  var nextBtn    = document.getElementById("wtNext");
  var screens    = [].slice.call(root.querySelectorAll(".wt-screen"));
  var segs       = prog ? [].slice.call(prog.querySelectorAll(".wt-seg-i")) : [];
  var icPause    = playBtn ? playBtn.querySelector(".wt-ic-pause") : null;
  var icPlay     = playBtn ? playBtn.querySelector(".wt-ic-play") : null;

  if (!stage || screens.length === 0) return;

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Pacing per contract §6 (~60–70s loop, full pacing per §9.1 decision). These are
  // the per-beat dwell floors; the actual duration is max(script length, this) via §5.
  var BEATS = [
    { name: "Personal Database", cap: "Bring the case file in",          dur: 4500 },
    { name: "Review Queue",      cap: "Read & verify it (OCR)",          dur: 6000 },
    { name: "Matter Overview",   cap: "It becomes a working matter",     dur: 5500 },
    { name: "Memory Review",     cap: "Facts become verified memory",    dur: 3000 },
    { name: "Ask",               cap: "Ask — get a cited answer",        dur: 11000 },
    { name: "AI Drafting",       cap: "A source-linked draft",           dur: 13000 }
  ];

  var current   = 0;
  var playing   = !prefersReduced;  // user's intent to auto-play
  var userDriven = false;           // visitor is hovering / interacting
  var inView    = true;
  var gen       = 0;                // invalidates stale scheduled steps
  var idleTimer = null;
  var advanceTimer = null;
  var beatDur   = 0;                // duration of the current beat (derived from its script, §5)

  root.classList.add("wt-ready");

  /* ---------------- helpers ---------------- */
  function q(i, sel) { var s = screens[i]; return s ? s.querySelector(sel) : null; }
  function setText(scope, sel, t) { if (!scope) return; var e = scope.querySelector(sel); if (e) e.textContent = t; }
  function swapClass(el, off, on) { if (!el) return; el.classList.remove(off); el.classList.add(on); }
  function clearAdvance() { if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; } }

  function moveCursorTo(i, sel) {
    if (!cursor || prefersReduced) return;
    var el = q(i, sel);
    if (!el) return;
    var sr = stage.getBoundingClientRect();
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) return;
    var x = r.left + r.width / 2 - sr.left - 5;
    var y = r.top + r.height / 2 - sr.top - 4;
    cursor.style.transform = "translate(" + x + "px," + y + "px)";
  }

  function pressCursor() {
    if (!cursor || prefersReduced) return;
    cursor.classList.add("is-press");
    cursor.classList.remove("is-click");
    void cursor.offsetWidth;
    cursor.classList.add("is-click");
    setTimeout(function () { if (cursor) cursor.classList.remove("is-press"); }, 150);
  }

  /* ============================================================
     PILLAR A — "SYSTEM THINKING" TOOLKIT  (contract §2, §5)
     Build-once helpers reused by every beat. All gen-guarded and
     cancelled on beat change so no rAF/timeout leaks (§8). Wired
     into the beats in later phases — no visible change in Phase 0.
     ============================================================ */
  var timeouts = [];
  var rafs = [];
  function later(fn, ms) {
    var id = setTimeout(function () { var k = timeouts.indexOf(id); if (k > -1) timeouts.splice(k, 1); fn(); }, ms || 0);
    timeouts.push(id); return id;
  }
  function frame(fn) {
    var id = requestAnimationFrame(function (t) { var k = rafs.indexOf(id); if (k > -1) rafs.splice(k, 1); fn(t); });
    rafs.push(id); return id;
  }
  function clearTimers() {
    timeouts.forEach(clearTimeout); timeouts.length = 0;
    rafs.forEach(cancelAnimationFrame); rafs.length = 0;
  }

  // transition overlay — one pointer-events:none layer in .wt-stage for fly ghosts (§5)
  var overlay = document.createElement("div");
  overlay.className = "wt-fly-overlay";
  overlay.setAttribute("aria-hidden", "true");
  stage.appendChild(overlay);
  function clearGhosts() { if (overlay) overlay.innerHTML = ""; }

  // countUp — rolls a number A→B via rAF, easeOut for a settled feel (§2)
  function countUp(el, from, to, ms, fmt) {
    if (!el) return;
    fmt = fmt || function (v) { return String(Math.round(v)); };
    if (prefersReduced || !ms) { el.textContent = fmt(to); return; }
    var myGen = gen, t0 = 0;
    frame(function step(ts) {
      if (myGen !== gen) return;
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / ms);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (p < 1) frame(step); else el.textContent = fmt(to);
    });
  }

  // streamText — reveals text word-by-word with fade-up (§2; §9.3 decision: word-by-word)
  function streamText(el, words, perWord, doneFn) {
    if (!el) return;
    var list = typeof words === "string" ? words.split(/\s+/) : words;
    el.textContent = "";
    if (prefersReduced) { el.textContent = list.join(" "); if (doneFn) doneFn(); return; }
    var myGen = gen, i = 0;
    (function next() {
      if (myGen !== gen) return;
      if (i >= list.length) { if (doneFn) doneFn(); return; }
      // emit the inter-word space as its OWN text node — a leading space inside
      // an inline-block .wt-w span collapses, which is what swallowed the gaps.
      if (i) el.appendChild(document.createTextNode(" "));
      var w = document.createElement("span");
      w.className = "wt-w";
      w.textContent = list[i];
      el.appendChild(w);
      frame(function () { if (myGen === gen) w.classList.add("is-in"); });
      i++;
      later(next, perWord || 90);
    })();
  }

  // populateRows — staggered slide/fade-in of a list of elements (§2)
  function populateRows(els, stagger, doneFn) {
    els = [].slice.call(els || []);
    if (prefersReduced) { els.forEach(function (e) { e.classList.add("wt-pop", "is-in"); }); if (doneFn) doneFn(); return; }
    var st = stagger || 120, myGen = gen;
    els.forEach(function (e) { e.classList.add("wt-pop"); e.classList.remove("is-in"); });
    els.forEach(function (e, k) { later(function () { if (myGen === gen) e.classList.add("is-in"); }, st * k); });
    if (doneFn) later(function () { if (myGen === gen) doneFn(); }, st * els.length);
  }

  // flyGhost — clones a chip and animates it A→B over the overlay (§2, §4). pointer-events:none.
  function flyGhost(fromEl, toEl, opts) {
    opts = opts || {};
    if (!overlay || prefersReduced || !fromEl || !toEl) { if (opts.done) opts.done(); return; }
    var sr = stage.getBoundingClientRect();
    var a = fromEl.getBoundingClientRect();
    var b = toEl.getBoundingClientRect();
    if ((!a.width && !a.height) || (!b.width && !b.height)) { if (opts.done) opts.done(); return; }
    var g = document.createElement("div");
    g.className = "wt-ghost" + (opts.cls ? " " + opts.cls : "");
    g.textContent = opts.label || (fromEl.textContent || "").trim().slice(0, 42);
    g.style.left = (a.left - sr.left) + "px";
    g.style.top = (a.top - sr.top) + "px";
    overlay.appendChild(g);
    var dx = (b.left + b.width / 2) - (a.left + a.width / 2);
    var dy = (b.top + b.height / 2) - (a.top + a.height / 2);
    var myGen = gen, dur = opts.dur || 600;
    frame(function () {
      if (myGen !== gen) { if (g.parentNode) g.parentNode.removeChild(g); return; }
      g.style.transition = "transform " + dur + "ms cubic-bezier(.16,1,.3,1), opacity " + dur + "ms ease";
      g.style.transform = "translate(" + dx + "px," + dy + "px) scale(" + (opts.scale != null ? opts.scale : 1) + ")";
      g.style.opacity = opts.fade != null ? opts.fade : "0.12";
    });
    later(function () { if (g.parentNode) g.parentNode.removeChild(g); if (opts.done) opts.done(); }, dur + 40);
  }

  /* ---------------- per-beat outcomes ---------------- */
  /* ---- Beat 1 — Upload (contract §3 Beat 1) ---- */
  function uploadDone() {
    var s = screens[0]; if (!s) return;
    var c = s.querySelector(".wt-check"); if (c) c.setAttribute("data-on", "true");
    s.classList.add("wt-done");  // modal closes + new row slides in ("Queued for reading…")
  }
  function ulDzHot(on)     { var s = screens[0]; if (!s) return; var d = s.querySelector(".wt-dz"); if (d) d.classList.toggle("is-hot", !!on); }       // step 1: zone hot
  function ulValidate()    { var s = screens[0]; if (!s) return; var e = s.querySelector(".wt-file-st"); if (e) { e.textContent = "PDF · 2.4 MB ✓"; e.classList.remove("is-validating"); } } // step 2: validated tick
  function ulExtractTip(on){ var s = screens[0]; if (!s) return; var x = s.querySelector(".wt-extract"); if (x) x.classList.toggle("is-tip", !!on); }   // step 3: tooltip foreshadows Beat 4
  function ulReset() {
    var s = screens[0]; if (!s) return;
    s.classList.remove("wt-done");
    var c = s.querySelector(".wt-check"); if (c) c.setAttribute("data-on", "false");
    ulDzHot(false); ulExtractTip(false);
    var e = s.querySelector(".wt-file-st"); if (e) { e.textContent = "validating…"; e.classList.add("is-validating"); }
  }
  function ulFinal() {
    var s = screens[0]; if (!s) return;
    var e = s.querySelector(".wt-file-st"); if (e) { e.textContent = "PDF · 2.4 MB ✓"; e.classList.remove("is-validating"); }
    uploadDone();
  }

  /* ---- Beat 2 — OCR + Verify (contract §3 Beat 2) ---- */
  function ocrScan()    { var s = screens[1]; if (s) { s.classList.add("is-scanning"); } }
  function ocrScanned() {                                                                                  // step 2: confidence chips count up
    var s = screens[1]; if (!s) return; s.classList.add("is-scanned");
    [].slice.call(s.querySelectorAll(".wt-conf-chip")).forEach(function (c) {
      countUp(c, 0, parseInt(c.getAttribute("data-to"), 10) || 0, 800, function (v) { return Math.round(v) + "%"; });
    });
  }
  function ocrIssues()  { var s = screens[1]; if (!s) return; populateRows(s.querySelectorAll(".wt-issue"), 180); }            // step 3: issue queue populates
  function ocrType()    { var s = screens[1]; if (!s) return; streamText(s.querySelector(".wt-corr-val"), "15-03-2024", 70); } // step 5: correction types
  function ocrApprove() {                                                                                  // step 6: apply → green/approved
    var s = screens[1]; if (!s) return;
    s.classList.add("is-scanned", "is-approved");
    var st = s.querySelector(".wt-issue.is-open .wt-istat"); if (st) st.textContent = "Approved";
  }
  function ocrCue()     { var s = screens[1]; if (!s) return; var c = s.querySelector("#wtOcrCue"); if (c) c.classList.add("is-show"); } // step 7: entering knowledge base
  function ocrReset() {
    var s = screens[1]; if (!s) return;
    s.classList.remove("is-scanning", "is-scanned", "is-approved");
    setText(s, ".wt-issue.is-open .wt-istat", "Correcting");
    [].slice.call(s.querySelectorAll(".wt-conf-chip")).forEach(function (c) { c.textContent = "0%"; });
    [].slice.call(s.querySelectorAll(".wt-issue")).forEach(function (e) { e.classList.add("wt-pop"); e.classList.remove("is-in"); });
    setText(s, ".wt-corr-val", "");
    var cue = s.querySelector("#wtOcrCue"); if (cue) cue.classList.remove("is-show");
  }
  function ocrFinal() {
    var s = screens[1]; if (!s) return;
    s.classList.add("is-scanned", "is-approved");
    [].slice.call(s.querySelectorAll(".wt-conf-chip")).forEach(function (c) { c.textContent = (parseInt(c.getAttribute("data-to"), 10) || 0) + "%"; });
    [].slice.call(s.querySelectorAll(".wt-issue")).forEach(function (e) { e.classList.add("wt-pop", "is-in"); });
    setText(s, ".wt-corr-val", "15-03-2024");
    var st = s.querySelector(".wt-issue.is-open .wt-istat"); if (st) st.textContent = "Approved";
  }

  function factVerify() {
    var s = screens[3]; if (!s) return;
    var sc = s.querySelector("#wtStatusChip b");
    if (sc) { sc.textContent = "Verified"; sc.classList.remove("wt-warn"); sc.classList.add("wt-good"); }
    var val = s.querySelector("#wtValidation b");
    if (val) { val.textContent = "Verified by you"; val.classList.remove("wt-warn"); val.classList.add("wt-good"); }
    var dot = s.querySelector("#wtTlDot"); if (dot) { dot.classList.remove("wt-dot-amber"); dot.classList.add("wt-dot-green", "wt-dot-check"); }
    setText(s, "#wtKpiNeeds", "11");
    var card = s.querySelector("#wtFactCard"); if (card) card.classList.add("is-verified");
  }

  function askCite()   { var s = screens[4]; if (s) { s.classList.add("is-answered", "is-cited"); var c = s.querySelector("[data-cursor=ask-cite]"); if (c) c.classList.add("is-active"); } }

  function draftFill() {
    var s = screens[5]; if (!s) return;
    s.classList.add("is-filled");
    setText(s, "#wtWordCount", "199 words");
  }

  /* ---- Beat 3 — Matter Overview "war room" assembly (contract §3 Beat 3) ---- */
  function moToast(txt)   { var s = screens[2]; if (!s) return; var t = s.querySelector("#wtMoToast"); if (t) { setText(t, ".wt-toast-tx", txt); t.classList.add("is-show"); } }
  function moHideToast()  { var s = screens[2]; if (!s) return; var t = s.querySelector("#wtMoToast"); if (t) t.classList.remove("is-show"); }
  function moTasks()      { var s = screens[2]; if (!s) return; populateRows(s.querySelectorAll(".wt-mo-tk"), 130); }   // step 2: task rows one-by-one
  function moRail() {                                                                                                    // step 3: right rail comes alive
    var s = screens[2]; if (!s) return;
    var ring = s.querySelector("#wtMoRing"); if (ring) frame(function () { if (ring) ring.style.strokeDashoffset = "25"; }); // 75% (offset 100→25)
    countUp(s.querySelector("#wtMoComp"), 0, 75, 850, function (v) { return Math.round(v) + "%"; });
    countUp(s.querySelector("#wtMoActiveLinked"), 0, 4, 700);
    countUp(s.querySelector("#wtMoMxDocs"), 0, 8, 850);
    countUp(s.querySelector("#wtMoMxAttn"), 0, 5, 850);
    countUp(s.querySelector("#wtMoMxTasks"), 0, 67, 950, function (v) { return Math.round(v) + "%"; });
  }
  function moLinkedDocs() {                                                                                              // step 4: linked-doc rows + FIR pulse + OCR counts
    var s = screens[2]; if (!s) return;
    populateRows(s.querySelectorAll(".wt-mo-lcol .wt-mo-lr"), 110);
    var fir = s.querySelector("#wtMoFirRow"); if (fir) later(function () { if (fir) fir.classList.add("wt-pulse"); }, 520);
    [].slice.call(s.querySelectorAll(".wt-oc[data-count]")).forEach(function (b) {
      countUp(b, 0, parseInt(b.getAttribute("data-count"), 10) || 0, 800, function (v) { return Math.round(v) + " issues"; });
    });
  }
  function moBlockTip(on) { var s = screens[2]; if (!s) return; var b = s.querySelector("#wtMoBlock"); if (b) b.classList.toggle("is-tip", !!on); }

  function moReset() {   // initial (pre-assembly) state so the entrance can play
    var s = screens[2]; if (!s) return;
    setText(s, "#wtMoComp", "0%");
    setText(s, "#wtMoActiveLinked", "0");
    setText(s, "#wtMoMxDocs", "0");
    setText(s, "#wtMoMxAttn", "0");
    setText(s, "#wtMoMxTasks", "0%");
    var ring = s.querySelector("#wtMoRing"); if (ring) ring.style.strokeDashoffset = "100";
    [].slice.call(s.querySelectorAll(".wt-oc[data-count]")).forEach(function (b) { b.textContent = "0 issues"; });
    [].slice.call(s.querySelectorAll(".wt-mo-tk")).forEach(function (r) { r.classList.add("wt-pop"); r.classList.remove("is-in"); });
    [].slice.call(s.querySelectorAll(".wt-mo-lcol .wt-mo-lr")).forEach(function (r) { r.classList.add("wt-pop"); r.classList.remove("is-in"); });
    var fir = s.querySelector("#wtMoFirRow"); if (fir) fir.classList.remove("wt-pulse");
    moHideToast(); moBlockTip(false);
  }
  function moFinal() {   // full end state for manual scrub + reduced motion (§5)
    var s = screens[2]; if (!s) return;
    setText(s, "#wtMoComp", "75%");
    setText(s, "#wtMoActiveLinked", "4");
    setText(s, "#wtMoMxDocs", "8");
    setText(s, "#wtMoMxAttn", "5");
    setText(s, "#wtMoMxTasks", "67%");
    var ring = s.querySelector("#wtMoRing"); if (ring) ring.style.strokeDashoffset = "25";
    [].slice.call(s.querySelectorAll(".wt-oc[data-count]")).forEach(function (b) { b.textContent = b.getAttribute("data-count") + " issues"; });
    [].slice.call(s.querySelectorAll(".wt-mo-tk")).forEach(function (r) { r.classList.add("wt-pop", "is-in"); });
    [].slice.call(s.querySelectorAll(".wt-mo-lcol .wt-mo-lr")).forEach(function (r) { r.classList.add("wt-pop", "is-in"); });
    moHideToast(); moBlockTip(false);
  }

  /* ---- Beat 6 — Draft generation (contract §3 Beat 6) ---- */
  var draftTitleText = null;  // captured from markup on first reset, restored for scrub/reduced
  var MAGIC_TEXT = "The applicant is a permanent resident with stable community ties and is unlikely to abscond or tamper with evidence if enlarged on bail.";
  function draftBody(s) { return [].slice.call(s.querySelectorAll("#wtDraftDoc > h4, #wtDraftDoc > p:not(#wtMagic), #wtDraftDoc > #wtDocApp")); }
  function draftGenBanner() {                                                                       // step 1: "Generating from 14 verified facts…"
    var s = screens[5]; if (!s) return;
    var g = s.querySelector("#wtGen"); if (g) g.classList.add("is-show");
    var bar = s.querySelector("#wtGenBar"); if (bar) frame(function () { if (bar) bar.style.width = "100%"; });
  }
  function draftHideBanner() { var s = screens[5]; if (!s) return; var g = s.querySelector("#wtGen"); if (g) g.classList.remove("is-show"); }
  function draftTitleStream() {                                                                     // step 2: title types (word-by-word, §9.3)
    var s = screens[5]; if (!s) return; var t = s.querySelector("#wtDocTitle");
    if (draftTitleText === null && t) draftTitleText = t.textContent;
    streamText(t, draftTitleText || "", 70);
  }
  function draftBodyIn() { var s = screens[5]; if (!s) return; populateRows(draftBody(s), 90); }    // step 2: body paragraphs stream in
  function draftQuickFill() { var s = screens[5]; if (!s) return; s.classList.add("is-filled"); setText(s, "#wtWordCount", "199 words"); } // step 3
  function draftMagic() {                                                                           // step 4: Magic Fill sentence types itself
    var s = screens[5]; if (!s) return;
    var m = s.querySelector("#wtMagic"); if (m) m.classList.add("wt-pop", "is-in");
    streamText(s.querySelector("#wtMagic .wt-magic-tx"), MAGIC_TEXT, 55);
  }
  function draftAnalysis() { var s = screens[5]; if (!s) return; populateRows(s.querySelectorAll(".wt-an-f"), 320); } // step 5: flags one-by-one
  function draftClaimTip(on) { var s = screens[5]; if (!s) return; var c = s.querySelector(".wt-srcclaim"); if (c) c.classList.toggle("is-tip", !!on); } // step 6
  function draftDone() { var s = screens[5]; if (!s) return; var d = s.querySelector("#wtDraftDone"); if (d) d.classList.add("is-show"); } // step 7

  function draftReset() {  // initial state so generation can play
    var s = screens[5]; if (!s) return;
    s.classList.remove("is-filled");
    setText(s, "#wtWordCount", "182 words");
    var g = s.querySelector("#wtGen"); if (g) g.classList.remove("is-show");
    var bar = s.querySelector("#wtGenBar"); if (bar) bar.style.width = "0";
    var t = s.querySelector("#wtDocTitle"); if (t) { if (draftTitleText === null) draftTitleText = t.textContent; t.textContent = ""; }
    draftBody(s).forEach(function (el) { el.classList.add("wt-pop"); el.classList.remove("is-in"); });
    var m = s.querySelector("#wtMagic"); if (m) { m.classList.add("wt-pop"); m.classList.remove("is-in"); }
    var mtx = s.querySelector("#wtMagic .wt-magic-tx"); if (mtx) mtx.textContent = "";
    [].slice.call(s.querySelectorAll(".wt-an-f")).forEach(function (el) { el.classList.add("wt-pop"); el.classList.remove("is-in"); });
    draftClaimTip(false);
    var d = s.querySelector("#wtDraftDone"); if (d) d.classList.remove("is-show");
  }
  function draftFinal() {  // full end state for manual scrub + reduced motion (§5)
    var s = screens[5]; if (!s) return;
    s.classList.add("is-filled");
    setText(s, "#wtWordCount", "199 words");
    var g = s.querySelector("#wtGen"); if (g) g.classList.remove("is-show");
    var bar = s.querySelector("#wtGenBar"); if (bar) bar.style.width = "100%";
    var t = s.querySelector("#wtDocTitle"); if (t) { if (draftTitleText === null) draftTitleText = t.textContent; t.textContent = draftTitleText; }
    draftBody(s).forEach(function (el) { el.classList.add("wt-pop", "is-in"); });
    var m = s.querySelector("#wtMagic"); if (m) m.classList.add("wt-pop", "is-in");
    var mtx = s.querySelector("#wtMagic .wt-magic-tx"); if (mtx) mtx.textContent = MAGIC_TEXT;
    [].slice.call(s.querySelectorAll(".wt-an-f")).forEach(function (el) { el.classList.add("wt-pop", "is-in"); });
    draftClaimTip(false);
    var d = s.querySelector("#wtDraftDone"); if (d) d.classList.remove("is-show");
  }

  /* ---- Beat 4 — Memory Review: extraction + verify (contract §3 Beat 4) ---- */
  function mrExtract()     { var s = screens[3]; if (!s) return; var o = s.querySelector("#wtExtract"); if (o) o.classList.add("is-show"); }      // step 1
  function mrExtractHide() { var s = screens[3]; if (!s) return; var o = s.querySelector("#wtExtract"); if (o) o.classList.remove("is-show"); }
  function mrFactsStream() {                                                                                                                       // step 2: facts stream + confidence count up
    var s = screens[3]; if (!s) return;
    var list = s.querySelector("#wtFactList"); if (list) list.setAttribute("aria-hidden", "false");
    populateRows(s.querySelectorAll("#wtFactList .wt-efact"), 220);
    [].slice.call(s.querySelectorAll("#wtFactList .wt-efact-c")).forEach(function (c) {
      countUp(c, 0, parseInt(c.getAttribute("data-to"), 10) || 0, 850, function (v) { return (v / 100).toFixed(2); });
    });
  }
  function mrKpis() {                                                                                                                              // step 2: KPIs count up (86/12/3/9)
    var s = screens[3]; if (!s) return;
    countUp(s.querySelector("#wtKpiTotal"), 0, 86, 900);
    countUp(s.querySelector("#wtKpiNeeds"), 0, 12, 900);
    countUp(s.querySelector("#wtKpiConflicts"), 0, 3, 900);
    countUp(s.querySelector("#wtKpiSources"), 0, 9, 900);
  }
  function drawGraph() { /* relationship graph deferred to v2 per §9.2 decision; clean insertion point (§8 progressive enhancement). */ }
  function mrTimeline() {                                                                                                                          // step 4: timeline builds + conflict
    var s = screens[3]; if (!s) return;
    populateRows(s.querySelectorAll(".wt-tl2"), 130);
    var c = s.querySelector("#wtTlConflict"); if (c) later(function () { if (c) c.classList.add("is-conflict"); }, 720);
  }
  function mrFocal() {                                                                                                                             // step 5: focal fact + snippets + corroboration
    var s = screens[3]; if (!s) return;
    populateRows(s.querySelectorAll("#wtFactCard, .wt-snip2, .wt-fv2-acts, .wt-fv2-impact"), 120);
    var cor = s.querySelector("#wtCorrob"); if (cor) later(function () { if (cor) cor.classList.add("is-show"); }, 560);
  }

  function mrReset() {  // un-verified + hidden initial state so extraction can play
    var s = screens[3]; if (!s) return;
    var sc = s.querySelector("#wtStatusChip b"); if (sc) { sc.textContent = "Needs Check"; sc.classList.remove("wt-good"); sc.classList.add("wt-warn"); }
    var val = s.querySelector("#wtValidation b"); if (val) { val.textContent = "Not yet verified by you"; val.classList.remove("wt-good"); val.classList.add("wt-warn"); }
    var dot = s.querySelector("#wtTlDot"); if (dot) { dot.classList.remove("wt-dot-green", "wt-dot-check"); dot.classList.add("wt-dot-amber"); }
    var card = s.querySelector("#wtFactCard"); if (card) card.classList.remove("is-verified");
    mrExtractHide();
    var list = s.querySelector("#wtFactList"); if (list) list.setAttribute("aria-hidden", "true");
    [].slice.call(s.querySelectorAll("#wtFactList .wt-efact")).forEach(function (e) { e.classList.add("wt-pop"); e.classList.remove("is-in"); });
    [].slice.call(s.querySelectorAll("#wtFactList .wt-efact-c")).forEach(function (c) { c.textContent = "0.00"; });
    setText(s, "#wtKpiTotal", "0"); setText(s, "#wtKpiNeeds", "0"); setText(s, "#wtKpiConflicts", "0"); setText(s, "#wtKpiSources", "0");
    [].slice.call(s.querySelectorAll(".wt-tl2")).forEach(function (e) { e.classList.add("wt-pop"); e.classList.remove("is-in"); });
    var cf = s.querySelector("#wtTlConflict"); if (cf) cf.classList.remove("is-conflict");
    [].slice.call(s.querySelectorAll("#wtFactCard, .wt-snip2, .wt-fv2-acts, .wt-fv2-impact")).forEach(function (e) { e.classList.add("wt-pop"); e.classList.remove("is-in"); });
    var cor = s.querySelector("#wtCorrob"); if (cor) cor.classList.remove("is-show");
  }
  function mrFinal() {  // full end state for manual scrub + reduced motion (§5)
    var s = screens[3]; if (!s) return;
    mrExtractHide();
    var list = s.querySelector("#wtFactList"); if (list) list.setAttribute("aria-hidden", "false");
    [].slice.call(s.querySelectorAll("#wtFactList .wt-efact")).forEach(function (e) { e.classList.add("wt-pop", "is-in"); });
    [].slice.call(s.querySelectorAll("#wtFactList .wt-efact-c")).forEach(function (c) { c.textContent = (parseInt(c.getAttribute("data-to"), 10) / 100).toFixed(2); });
    setText(s, "#wtKpiTotal", "86"); setText(s, "#wtKpiConflicts", "3"); setText(s, "#wtKpiSources", "9");
    [].slice.call(s.querySelectorAll(".wt-tl2")).forEach(function (e) { e.classList.add("wt-pop", "is-in"); });
    var cf = s.querySelector("#wtTlConflict"); if (cf) cf.classList.add("is-conflict");
    [].slice.call(s.querySelectorAll("#wtFactCard, .wt-snip2, .wt-fv2-acts, .wt-fv2-impact")).forEach(function (e) { e.classList.add("wt-pop", "is-in"); });
    var cor = s.querySelector("#wtCorrob"); if (cor) cor.classList.add("is-show");
    factVerify();  // Verified, dot green, Needs-Review 12→11, card verified (step 6)
  }

  /* ---- Beat 5 — Ask: streaming answer + trace-back (contract §3 Beat 5) ---- */
  var askQuestionText = null, askLeadText = null;  // captured from markup, restored for scrub/reduced
  function askCtxShow() { var s = screens[4]; if (!s) return; var c = s.querySelector("#wtAskCtx"); if (c) c.classList.add("is-show"); } // step 1
  function askQuestionType() {                                                                                                          // step 2: question types in
    var s = screens[4]; if (!s) return; var b = s.querySelector(".wt-ask-ub");
    if (askQuestionText === null && b) askQuestionText = b.textContent;
    streamText(b, askQuestionText || "", 55);
  }
  function askTraverse() { var s = screens[4]; if (!s) return; var t = s.querySelector(".wt-ask-thinking"); if (t) t.classList.add("is-traverse"); } // step 3a
  function askStreamAnswer() {                                                                                                          // step 3b: answer streams, citations pop
    var s = screens[4]; if (!s) return;
    s.classList.add("is-answered");  // hides thinking, shows answer block
    var lines = [].slice.call(s.querySelectorAll(".wt-ask-ab .wt-ln"));
    var lead = lines[0];
    if (lead) {                      // lead line types word-by-word (§9.3); structured lines below fade in (preserve embedded cites/bold)
      lead.classList.add("wt-pop", "is-in");
      if (askLeadText === null) askLeadText = lead.textContent;
      streamText(lead, askLeadText || "", 60);
    }
    populateRows(lines.slice(1), 360);
  }
  function askCiteTrace() {                                                                                                             // step 4: open source, highlight passage, trace
    var s = screens[4]; if (!s) return;
    askCite();  // is-cited: source panel opens, passage highlight draws (wt-pl-hl)
    flyGhost(s.querySelector("[data-cursor=ask-cite]"), s.querySelector(".wt-pl-hl"), { label: "FIR p.1", dur: 620, fade: "0", scale: 0.9 });
  }
  function askEmphasizeRefusal() { var s = screens[4]; if (!s) return; var r = s.querySelector("#wtRefusal"); if (r) r.classList.add("is-emph"); } // step 5

  function askReset() {  // pre-answer state so the conversation can play
    var s = screens[4]; if (!s) return;
    s.classList.remove("is-answered", "is-cited");
    var ac = s.querySelector("[data-cursor=ask-cite]"); if (ac) ac.classList.remove("is-active");
    var ctx = s.querySelector("#wtAskCtx"); if (ctx) ctx.classList.remove("is-show");
    var b = s.querySelector(".wt-ask-ub"); if (b) { if (askQuestionText === null) askQuestionText = b.textContent; b.textContent = ""; }
    var t = s.querySelector(".wt-ask-thinking"); if (t) t.classList.remove("is-traverse");
    [].slice.call(s.querySelectorAll(".wt-ask-ab .wt-ln")).forEach(function (e) { e.classList.add("wt-pop"); e.classList.remove("is-in"); });
    var r = s.querySelector("#wtRefusal"); if (r) r.classList.remove("is-emph");
  }
  function askFinal() {  // full end state for manual scrub + reduced motion (§5)
    var s = screens[4]; if (!s) return;
    var ctx = s.querySelector("#wtAskCtx"); if (ctx) ctx.classList.add("is-show");
    var b = s.querySelector(".wt-ask-ub"); if (b) { if (askQuestionText === null) askQuestionText = b.textContent; b.textContent = askQuestionText; }
    [].slice.call(s.querySelectorAll(".wt-ask-ab .wt-ln")).forEach(function (e) { e.classList.add("wt-pop", "is-in"); });
    var lead = s.querySelector(".wt-ask-ab .wt-ln"); if (lead && askLeadText !== null) lead.textContent = askLeadText;
    var r = s.querySelector("#wtRefusal"); if (r) r.classList.add("is-emph");
    askCite();  // is-answered + is-cited + cite active
  }

  /* ---------------- reset (entrance) ---------------- */
  function resetBeat(i) {
    var s = screens[i]; if (!s) return;
    switch (i) {
      case 0:
        ulReset();
        break;
      case 1:
        ocrReset();
        break;
      case 2:
        moReset();
        break;
      case 3:
        mrReset();
        break;
      case 4:
        askReset();
        break;
      case 5:
        draftReset();
        break;
    }
  }

  /* final (static) state — reduced motion + manual stepping */
  function applyFinal(i) {
    switch (i) {
      case 0: ulFinal(); break;
      case 1: ocrFinal(); break;
      case 2: moFinal(); break;
      case 3: mrFinal(); break;
      case 4: askFinal(); break;
      case 5: draftFinal(); break;
    }
  }

  /* ---------------- scripted choreography ---------------- */
  function runSeq(myGen, actions, idx) {
    idx = idx || 0;
    if (idx >= actions.length) return;
    if (myGen !== gen || !playing || userDriven || !inView) return;
    var a = actions[idx];
    later(function () {
      if (myGen !== gen || !playing || userDriven || !inView) return;
      // cursor mode (§2/§5): 'system' = product works itself (cursor resting/hidden),
      // 'user' = a human action (cursor visible + moves/clicks). Undefined = legacy user step.
      if (a.mode === "system") root.classList.add("wt-sys");
      else if (a.mode === "user") root.classList.remove("wt-sys");
      try { if (a.do) a.do(); } catch (e) {}
      runSeq(myGen, actions, idx + 1);
    }, a.wait || 0);
  }

  function buildSeq(i) {
    var seq;
    switch (i) {
      case 0:
        // Beat 1 — upload (§3 Beat 1). ~Half the original dwell (§6 tuned 2026).
        seq = [
          { wait: 400,  mode: "user",   do: function () { moveCursorTo(0, ".wt-dz"); ulDzHot(true); } },                          // 1: drag onto dropzone → hot
          { wait: 450,  mode: "system", do: function () { ulValidate(); } },                                                      // 2: file card validating tick
          { wait: 500,  mode: "user",   do: function () { moveCursorTo(0, ".wt-extract"); ulExtractTip(true); } },                // 3: toggle Extract Facts (tooltip foreshadows Beat 4)
          { wait: 420,  mode: "user",   do: function () { pressCursor(); var c = q(0, ".wt-check"); if (c) c.setAttribute("data-on", "true"); } },
          { wait: 460,  mode: "user",   do: function () { moveCursorTo(0, "[data-cursor=upload]"); ulExtractTip(false); } },       // 4: click Upload
          { wait: 450,  mode: "user",   do: function () { pressCursor(); uploadDone(); } }                                        // 5: row slides in (Processing · Queued)
        ];
        break;
      case 1:
        // Beat 2 — OCR + verify (§3 Beat 2). ~Half the original dwell.
        seq = [
          { wait: 250,  mode: "system", do: function () { ocrScan(); } },                                                         // 1: scan beam sweeps
          { wait: 900,  mode: "system", do: function () { ocrScanned(); } },                                                      // 2: confidence chips count up + script badge
          { wait: 600,  mode: "system", do: function () { ocrIssues(); } },                                                       // 3: issue queue populates
          { wait: 600,  mode: "system", do: function () { ocrType(); } },                                                         // 4/5: open arrest issue (pre-open) → correction types
          { wait: 650,  mode: "user",   do: function () { moveCursorTo(1, "[data-cursor=approve-issue]"); } },                    // 6: cursor to Apply
          { wait: 480,  mode: "user",   do: function () { pressCursor(); ocrApprove(); } },                                       // 6: apply → green / Approved
          { wait: 450,  mode: "system", do: function () { ocrCue(); } }                                                          // 7: page approved — entering knowledge base
        ];
        break;
      case 2:
        // Beat 3 — assemble the war room (§3 Beat 3). System builds it; cursor rests until the
        // blocking-issue hover. Linked Documents + OCR Issues now populate the instant the task
        // table finishes staggering (the right rail counts up alongside them). ~Half the dwell.
        seq = [
          { wait: 150,  mode: "system", do: function () { moToast("Creating matter…"); } },                 // 1: creating matter
          { wait: 600,  mode: "system", do: function () { moToast("Matter assembled · State vs Ramesh Kumar"); moTasks(); } }, // 2: title/cards (CSS reveal) → task rows stagger
          { wait: 750,  mode: "system", do: function () { moLinkedDocs(); moRail(); } },                     // 3: linked-doc + OCR rows fire as the task table completes; rail counts up with them
          { wait: 1500, mode: "user",   do: function () { moHideToast(); moveCursorTo(2, "#wtMoBlock"); } }, // 4: cursor to blocking issue
          { wait: 600,  mode: "user",   do: function () { moBlockTip(true); } }                              // 4: tooltip foreshadows Beat 4
        ];
        break;
      case 3:
        // Beat 4 — extraction + memory verify (§3 Beat 4). Graph (step 3) deferred per §9.2.
        // ~Half the dwell, and the beat now ends right after the Approve click (no idle tail).
        seq = [
          { wait: 200,  mode: "system", do: function () { mrExtract(); } },                                  // 1: extracting, triggered by linkage
          { wait: 800,  mode: "system", do: function () { mrExtractHide(); mrFactsStream(); mrKpis(); } },   // 2: facts stream + confidence + KPIs count up
          { wait: 850,  mode: "system", do: function () { drawGraph(); mrTimeline(); } },                    // 3: (graph deferred) → 4: timeline builds + conflict
          { wait: 850,  mode: "system", do: function () { mrFocal(); } },                                    // 5: focal fact + snippets + corroboration link
          { wait: 800,  mode: "user",   do: function () { moveCursorTo(3, ".wt-fv-approve"); } },            // 6: cursor to Approve
          { wait: 450,  mode: "user",   do: function () { pressCursor(); factVerify(); } }                   // 6: approve → Verified, Needs-Review 12→11
        ];
        break;
      case 4:
        // Beat 5 — ask, stream a cited answer, trace back (§3 Beat 5)
        seq = [
          { wait: 300,  mode: "system", do: function () { askCtxShow(); } },                              // 1: @context lands (Arrest date)
          { wait: 950,  mode: "user",   do: function () { askQuestionType(); } },                         // 2: question types in
          { wait: 1900, mode: "system", do: function () { askTraverse(); } },                             // 3: thinking → traversing fact graph
          { wait: 1400, mode: "system", do: function () { askStreamAnswer(); } },                         // 3: answer streams word-by-word, citations pop
          { wait: 2600, mode: "user",   do: function () { moveCursorTo(4, "[data-cursor=ask-cite]"); } }, // 4: cursor to citation
          { wait: 600,  mode: "user",   do: function () { pressCursor(); askCiteTrace(); } },             // 4: click → source opens, passage highlights, trace
          { wait: 900,  mode: "system", do: function () { askEmphasizeRefusal(); } }                      // 5: honest-refusal emphasized
        ];
        break;
      case 5:
        // Beat 6 — show generation (§3 Beat 6). System writes the draft; cursor rests until step 6.
        seq = [
          { wait: 300,  mode: "system", do: function () { draftGenBanner(); } },                          // 1: generating from 14 verified facts
          { wait: 1700, mode: "system", do: function () { draftHideBanner(); draftTitleStream(); } },     // 2: title types
          { wait: 950,  mode: "system", do: function () { draftBodyIn(); } },                             // 2: body paragraphs stream in
          { wait: 1500, mode: "system", do: function () { draftQuickFill(); } },                          // 3: Quick Fill placeholders resolve + source chips
          { wait: 1250, mode: "system", do: function () { draftMagic(); } },                              // 4: Magic Fill narrative sentence
          { wait: 1500, mode: "system", do: function () { draftAnalysis(); } },                           // 5: analysis flags appear one-by-one
          { wait: 1450, mode: "user",   do: function () { moveCursorTo(5, "[data-cursor=draft-claim]"); draftClaimTip(true); } }, // 6: hover source-linked claim → FIR p.1 (golden thread)
          { wait: 900,  mode: "system", do: function () { draftDone(); } }                                // 7: end cue
        ];
        break;
      default:
        seq = [];
    }
    return seq;
  }

  /* Beat duration derived from the script (§5): sum of step waits + a tail
     dwell, floored at the legacy BEATS[i].dur so a beat never advances
     mid-animation. As scripts get ~3× longer in later phases the derived
     value naturally drives the advance; §6 pacing lives in BEATS[i].dur. */
  var TAIL_DWELL = 600;
  function seqDuration(seq) {
    var sum = 0;
    for (var k = 0; k < seq.length; k++) sum += (seq[k].wait || 0);
    return sum + TAIL_DWELL;
  }

  /* ---------------- hand-off transitions (contract §4) ---------------- */
  // The subject of beat N visibly travels into beat N+1 via a fly ghost over the
  // shared overlay. Keyed by the beat being entered (screen index). 5→0 wrap: none.
  function transitionInto(from, to) {
    if (prefersReduced) return;
    var t;
    switch (to) {
      case 1: t = { from: q(0, ".wt-pdb-row.wt-row-new"), to: q(1, ".wt-scanpage"),        label: "FIR_127_2024.pdf" }; break;        // 1→2 FIR row → OCR page
      case 2: t = { from: q(1, ".wt-scanpage"),           to: q(2, ".wt-mo-titlerow h1"),  label: "FIR · approved" };    break;        // 2→3 approved doc → matter title
      case 3: t = { from: q(2, "#wtMoMemBadge"),          to: q(3, ".wt-tabs b.is-on"),    label: "Fact Memory" };       break;        // 3→4 fact-memory badge → Memory Review
      case 4: t = { from: q(3, "#wtFactCard .wt-fv2-stmt"), to: q(4, "#wtAskCtx"),          label: "Arrest date · verified" }; break;   // 4→5 verified fact → Ask context
      case 5: t = { from: q(4, ".wt-ask-ab .wt-cite"),    to: q(5, "#wtDraftClaim"),       label: "FIR p.1" };           break;        // 5→6 cited claim → draft sentence
      default: return;  // 6→1 loop restart: no fly
    }
    if (t && t.from && t.to) flyGhost(t.from, t.to, { label: t.label, dur: 600 });
  }

  /* ---------------- navigation ---------------- */
  function setChrome(i) {
    if (screenName) screenName.textContent = BEATS[i].name;
    if (caption) caption.textContent = BEATS[i].cap;
    segs.forEach(function (seg, idx) {
      seg.classList.toggle("is-done", idx < i);
      seg.classList.toggle("is-active", idx === i);
      if (idx === i) {
        var live = playing && inView && !userDriven && !prefersReduced;
        seg.style.setProperty("--dur", (live ? beatDur : 0) + "ms");
      }
    });
    root.classList.toggle("is-paused", !playing || userDriven);
  }

  function showScreen(i) {
    screens.forEach(function (s, idx) {
      s.classList.toggle("is-active", idx === i);
      s.setAttribute("aria-hidden", idx === i ? "false" : "true");
    });
  }

  function go(i, animated, isAdvance) {
    gen++;
    var myGen = gen;
    clearAdvance();
    clearTimers();   // cancel any toolkit rAF/timeouts from the prior beat (§8)
    clearGhosts();   // clear the transition overlay (§5)
    root.classList.remove("wt-sys");  // each beat starts with the cursor in its default mode
    var from = current;
    current = Math.max(0, Math.min(screens.length - 1, i));
    resetBeat(current);

    var seq = buildSeq(current);
    beatDur = Math.max(seqDuration(seq), BEATS[current].dur);

    showScreen(current);
    setChrome(current);

    if (prefersReduced || !animated) {
      applyFinal(current);
      return;
    }
    if (!playing || userDriven || !inView) return;

    root.classList.add("is-playing");
    if (isAdvance) transitionInto(from, current);  // §5: hand-off fly only on sequential auto-advance
    runSeq(myGen, seq, 0);
    advanceTimer = setTimeout(function () {
      if (myGen === gen && playing && !userDriven && inView) {
        go((current + 1) % screens.length, true, true);
      }
    }, beatDur);
  }

  /* ---------------- play / pause / step ---------------- */
  function setPlayIcon() {
    if (icPause) icPause.hidden = !playing;
    if (icPlay) icPlay.hidden = playing;
    if (playBtn) playBtn.setAttribute("aria-label", playing ? "Pause walkthrough" : "Play walkthrough");
  }

  function pauseAuto() {
    playing = false;
    clearAdvance();
    root.classList.remove("is-playing");
    root.classList.add("is-paused");
    setPlayIcon();
  }

  function playAuto() {
    playing = true;
    userDriven = false;
    root.classList.remove("is-userdriven", "is-paused");
    setPlayIcon();
    go(current, true);
  }

  function manualGo(i) {
    // explicit step / scrub → pause the tour, show that beat fully + interactive
    playing = false;
    userDriven = false;
    root.classList.remove("is-playing", "is-userdriven");
    clearIdle();
    setPlayIcon();
    go(i, false);
    root.classList.add("is-paused");
  }

  /* ---------------- handoff (hover / interact) ---------------- */
  function clearIdle() { if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; } }

  function onUserActivity() {
    if (!playing) { return; } // already paused/manual — nothing to interrupt
    if (!userDriven) {
      userDriven = true;
      root.classList.add("is-userdriven", "is-paused");
      root.classList.remove("is-playing");
      clearAdvance();
    }
    clearIdle();
    idleTimer = setTimeout(function () {
      userDriven = false;
      root.classList.remove("is-userdriven");
      if (playing && inView) playAuto();
    }, 5000);
  }

  /* ---------------- interactive targets (on-rails) ---------------- */
  function wireInteractions() {
    if (screens[0]) {
      var ex = screens[0].querySelector(".wt-extract");
      if (ex) ex.addEventListener("click", function () { var c = screens[0].querySelector(".wt-check"); if (c) c.setAttribute("data-on", c.getAttribute("data-on") === "true" ? "false" : "true"); });
      var up = screens[0].querySelector("[data-cursor=upload]");
      if (up) up.addEventListener("click", uploadDone);
    }
    if (screens[1]) {
      var ap = screens[1].querySelector("[data-cursor=approve-issue]");
      if (ap) ap.addEventListener("click", ocrApprove);
      var appg = screens[1].querySelector(".wt-iq-foot .wt-btn-amber");
      if (appg) appg.addEventListener("click", ocrApprove);
    }
    if (screens[3]) {
      var fa = screens[3].querySelector(".wt-fv-approve");
      if (fa) fa.addEventListener("click", factVerify);
    }
    if (screens[4]) {
      [].slice.call(screens[4].querySelectorAll(".wt-cite")).forEach(function (chip) {
        chip.addEventListener("click", askCite);
      });
    }
    if (screens[5]) {
      var mfill = screens[5].querySelector("[data-cursor=magic-fill]");
      if (mfill) mfill.addEventListener("click", draftFill);
    }
  }

  /* ---------------- controls ---------------- */
  if (playBtn) playBtn.addEventListener("click", function () { if (playing) pauseAuto(); else playAuto(); });
  if (prevBtn) prevBtn.addEventListener("click", function () { manualGo((current - 1 + screens.length) % screens.length); });
  if (nextBtn) nextBtn.addEventListener("click", function () { manualGo((current + 1) % screens.length); });
  segs.forEach(function (seg) {
    seg.addEventListener("click", function () {
      var n = parseInt(seg.getAttribute("data-go"), 10);
      if (!isNaN(n)) manualGo(n - 1);
    });
  });

  /* handoff listeners on the stage only (controls are outside it) */
  ["pointerenter", "pointermove", "pointerdown", "keydown"].forEach(function (ev) {
    stage.addEventListener(ev, onUserActivity, { passive: true });
  });

  wireInteractions();
  setPlayIcon();

  /* ---------------- viewport gating + start ---------------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        inView = e.isIntersecting;
        if (!inView) {
          clearAdvance();
        } else if (playing && !userDriven && !prefersReduced) {
          playAuto();
        }
      });
    }, { threshold: 0.2 });
    io.observe(root);
  }

  // first paint: show beat 1; start the tour shortly after (lets the hero intro settle)
  showScreen(0);
  setChrome(0);
  if (prefersReduced) {
    applyFinal(0);
  } else {
    setTimeout(function () { if (playing && inView && !userDriven) go(0, true); }, 850);
  }
})();
