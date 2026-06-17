/* ============================================================
   LawVriksh — GSAP choreography
   ============================================================ */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  /* the page opens with a preloader intro — always start at the top
     (also avoids scroll-restoration racing ScrollTrigger setup) */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = typeof window.gsap !== "undefined";

  /* ---------- helpers ---------- */
  function splitWords(el) {
    if (el.dataset.split) return;
    el.dataset.split = "1";
    var text = el.textContent.trim();
    el.textContent = "";
    text.split(/\s+/).forEach(function (word, i) {
      var outer = document.createElement("span");
      outer.className = "w";
      var inner = document.createElement("span");
      inner.className = "wi";
      inner.textContent = word;
      outer.appendChild(inner);
      el.appendChild(outer);
      el.appendChild(document.createTextNode(" "));
    });
  }

  /* ---------- nav ---------- */
  var nav = document.getElementById("nav");
  var onScroll = function () {
    nav.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var burger = document.getElementById("navBurger");
  var menu = document.getElementById("mobileMenu");
  function closeMenu() {
    burger.classList.remove("is-open");
    menu.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
  burger.addEventListener("click", function () {
    var open = !menu.classList.contains("is-open");
    burger.classList.toggle("is-open", open);
    menu.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
  });
  menu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", closeMenu);
  });

  /* ---------- placeholder links (Pricing / Blogs / …) ---------- */
  document.querySelectorAll('a[href="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); });
  });

  /* ---------- FAQ accordion (no GSAP needed) ---------- */
  var faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach(function (item) {
    var btn = item.querySelector(".faq-q");
    var panel = item.querySelector(".faq-a");
    btn.addEventListener("click", function () {
      var wasOpen = item.classList.contains("is-open");
      faqItems.forEach(function (other) {
        other.classList.remove("is-open");
        other.querySelector(".faq-a").style.maxHeight = "";
        other.querySelector(".faq-q").setAttribute("aria-expanded", "false");
      });
      if (!wasOpen) {
        item.classList.add("is-open");
        panel.style.maxHeight = panel.scrollHeight + "px";
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* ---------- no GSAP / reduced motion fallback ---------- */
  if (!hasGSAP || prefersReduced) {
    document.documentElement.classList.remove("js");
    var pre = document.getElementById("preloader");
    if (pre) pre.style.display = "none";
    return;
  }

  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

  /* smooth anchor scrolling (replaces CSS scroll-behavior:smooth) */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      gsap.to(window, {
        scrollTo: { y: target, offsetY: 70 },
        duration: 1,
        ease: "power3.inOut"
      });
    });
  });

  /* split headline targets */
  document.querySelectorAll(".split-words").forEach(splitWords);

  /* ---------- preloader + hero intro ---------- */
  /* safety net: never let the preloader block the page (throttled tabs,
     slow devices) — force-remove it if the intro hasn't done so in time */
  setTimeout(function () {
    var p = document.getElementById("preloader");
    if (p) {
      p.style.transition = "opacity 0.4s ease";
      p.style.opacity = "0";
      setTimeout(function () { if (p.parentNode) p.remove(); }, 450);
    }
  }, 3800);

  var intro = gsap.timeline({ defaults: { ease: "power3.out" } });

  intro
    .from(".preloader-logo", { y: 18, opacity: 0, duration: 0.5 })
    .from(".preloader-word", { y: 14, opacity: 0, duration: 0.45 }, "-=0.25")
    .to(".preloader-inner", { opacity: 0, y: -16, duration: 0.4, delay: 0.35 })
    .to("#preloader", {
      yPercent: -100,
      duration: 0.7,
      ease: "power4.inOut",
      onComplete: function () {
        var p = document.getElementById("preloader");
        if (p) p.remove();
      }
    })
    .from(".nav-inner", { y: -22, opacity: 0, duration: 0.6 }, "-=0.35")
    .from(".hero-eyebrow", { y: 18, opacity: 0, duration: 0.5 }, "-=0.4")
    .from(".hero-headline .wi", {
      yPercent: 115,
      duration: 0.85,
      stagger: 0.045,
      ease: "power4.out"
    }, "-=0.3")
    .from(".hero-support", { y: 18, opacity: 0, duration: 0.5 }, "-=0.4")
    .from(".hero-sub", { y: 22, opacity: 0, duration: 0.6 }, "-=0.35")
    .from(".hero-actions", { y: 20, opacity: 0, duration: 0.55 }, "-=0.4")
    .from(".hero-trust li", { y: 14, opacity: 0, duration: 0.45, stagger: 0.07 }, "-=0.38")
    .from(".hero-demo", {
      y: 50, opacity: 0, rotateX: 8,
      duration: 1, ease: "power3.out"
    }, "-=0.85");

  /* ---------- hero flagship demo (Source-Linked Ask) lives in its own
       module at the bottom of this file so it runs even under reduced
       motion (where this IIFE returns early). ---------- */

  /* subtle parallax on demo while scrolling */
  gsap.to(".hero-demo", {
    y: -40,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 1 }
  });

  /* ---------- marquee ---------- */
  var track = document.getElementById("marqueeTrack");
  if (track) {
    var groupW = track.children[0].offsetWidth;
    gsap.to(track, {
      x: -groupW,
      duration: 22,
      ease: "none",
      repeat: -1,
      modifiers: {
        x: function (x) { return (parseFloat(x) % groupW) + "px"; }
      }
    });
  }

  /* ---------- generic reveals (skip items inside a stagger group) ---------- */
  gsap.utils.toArray("[data-reveal]").forEach(function (el) {
    if (el.closest("[data-reveal-group]")) return;
    gsap.to(el, {
      opacity: 1, y: 0,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 86%" }
    });
  });

  /* ---------- grouped cascade reveals (bento / cards / ledgers) ---------- */
  gsap.utils.toArray("[data-reveal-group]").forEach(function (group) {
    var items = group.querySelectorAll("[data-reveal]");
    gsap.to(items, {
      opacity: 1, y: 0,
      duration: 0.85,
      ease: "power3.out",
      stagger: { each: 0.08, from: "start" },
      scrollTrigger: {
        trigger: group,
        start: "top 84%",
        onEnter: function () { group.classList.add("is-in"); }
      }
    });
  });

  /* ---------- accent rule draw-ins (philosophy) ---------- */
  gsap.utils.toArray(".philo-closing").forEach(function (el) {
    ScrollTrigger.create({
      trigger: el, start: "top 80%",
      onEnter: function () { el.classList.add("is-in"); }
    });
  });

  /* split headline scroll reveals (sections other than hero) */
  gsap.utils.toArray(".pas-headline, .section-headline, .cta-headline, .vision-headline").forEach(function (el) {
    gsap.from(el.querySelectorAll(".wi"), {
      yPercent: 110,
      duration: 0.8,
      stagger: 0.03,
      ease: "power4.out",
      scrollTrigger: { trigger: el, start: "top 85%" }
    });
  });

  /* pas blocks fade in */
  gsap.utils.toArray(".pas-block").forEach(function (el) {
    gsap.to(el, {
      opacity: 1,
      duration: 0.8,
      ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 80%" }
    });
  });

  /* ---------- PAS stage choreography (desktop only) ---------- */
  ScrollTrigger.matchMedia({
    "(min-width: 861px)": function () {
      var chaos = gsap.utils.toArray("[data-chaos]");

      /* chaos drifts in once, then floats idly */
      gsap.from(chaos, {
        opacity: 0,
        y: 60,
        scale: 0.85,
        duration: 0.9,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: { trigger: "#pasProblem", start: "top 75%" }
      });
      /* gentle idle float — uses yPercent so it never conflicts with the
         y-based reveal tween above (and the collapse runs on #chaosLayer) */
      chaos.forEach(function (c, i) {
        gsap.to(c, {
          yPercent: 6 + (i % 3) * 4,
          duration: 2.4 + i * 0.3,
          yoyo: true,
          repeat: -1,
          ease: "sine.inOut"
        });
      });

      /* one scrubbed sequence across the whole section so ordering is
         deterministic: scattered documents (the chaos) collapse as the order
         card assembles (the relief). The old 11:30 PM night-veil beat was
         removed — only the two visual states remain. */
      var seq = gsap.timeline({
        scrollTrigger: {
          trigger: ".pas",
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6
        }
      });
      seq
        .to({}, { duration: 0.6 })                                       /* hold on the chaos */
        .fromTo("#chaosLayer",
          { scale: 1, opacity: 1, transformOrigin: "50% 50%" },
          { scale: 0.45, opacity: 0, duration: 0.7, ease: "power3.in" })
        .to("#orderCard", { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.3)" }, "-=0.2")
        .from("#orderCard .order-row", { y: 14, opacity: 0, duration: 0.45, stagger: 0.08, ease: "power2.out" }, "-=0.15")
        .to({}, { duration: 1.4 });                                      /* long hold on the order */
    }
  });

  /* ---------- How it works — rail fill + active step ---------- */
  var stepsEl = document.querySelector(".steps");
  if (stepsEl) {
    var fill = document.getElementById("stepsFill");
    if (fill) {
      gsap.to(fill, {
        height: "100%",
        ease: "none",
        scrollTrigger: {
          trigger: stepsEl,
          start: "top 60%",
          end: "bottom 75%",
          scrub: 0.5
        }
      });
    }
    gsap.utils.toArray(".step").forEach(function (step) {
      ScrollTrigger.create({
        trigger: step,
        start: "top 60%",
        end: "bottom 60%",
        onToggle: function (self) { step.classList.toggle("is-active", self.isActive); }
      });
    });
  }

  /* ---------- vision text scrub ---------- */
  var visionEl = document.getElementById("visionText");
  if (visionEl) {
    var vwords = visionEl.textContent.trim().split(/\s+/);
    visionEl.textContent = "";
    vwords.forEach(function (w, i) {
      var s = document.createElement("span");
      s.className = "vw" + (i >= vwords.length - 3 ? " vw-em" : "");
      s.textContent = w;
      visionEl.appendChild(s);
      visionEl.appendChild(document.createTextNode(" "));
    });
    gsap.to(visionEl.querySelectorAll(".vw"), {
      opacity: 1,
      stagger: 0.08,
      ease: "none",
      scrollTrigger: {
        trigger: visionEl,
        start: "top 78%",
        end: "top 30%",
        scrub: 0.6
      }
    });
  }

  /* ---------- CTA counter ---------- */
  var countEl = document.getElementById("ctaCount");
  if (countEl) {
    var counter = { v: 0 };
    gsap.to(counter, {
      v: 250,
      duration: 1.6,
      ease: "power2.out",
      scrollTrigger: { trigger: ".cta-panel", start: "top 70%" },
      onUpdate: function () {
        countEl.textContent = Math.round(counter.v);
      }
    });
  }

  /* ---------- magnetic buttons (fine pointers only) ---------- */
  if (window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll("[data-magnetic]").forEach(function (btn) {
      var qx = gsap.quickTo(btn, "x", { duration: 0.35, ease: "power3.out" });
      var qy = gsap.quickTo(btn, "y", { duration: 0.35, ease: "power3.out" });
      btn.addEventListener("mousemove", function (e) {
        var r = btn.getBoundingClientRect();
        qx((e.clientX - (r.left + r.width / 2)) * 0.22);
        qy((e.clientY - (r.top + r.height / 2)) * 0.22);
      });
      btn.addEventListener("mouseleave", function () { qx(0); qy(0); });
    });
  }

  /* ---------- feature demos (.pf) — entrance reveal on scroll ---------- */
  (function () {
    var demos = document.querySelectorAll("[data-pf]");
    if (!demos.length) return;
    demos.forEach(function (d) { d.classList.add("js-anim"); });
    if (!("IntersectionObserver" in window)) {
      demos.forEach(function (d) { d.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.35 });
    demos.forEach(function (d) { io.observe(d); });
  })();

  /* refresh after fonts/images settle */
  window.addEventListener("load", function () {
    ScrollTrigger.refresh();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();

/* ============================================================
   FLAGSHIP DEMO — Source-Linked Ask
   Self-contained + on-rails. Runs even under reduced motion
   (degrades to a static answered state with working clicks).
   ============================================================ */
(function () {
  "use strict";

  var root = document.getElementById("askDemo");
  if (!root) return;

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = typeof window.gsap !== "undefined";
  var animate = hasGSAP && !prefersReduced;

  var elThinking = document.getElementById("askThinking");
  var elAnswer = document.getElementById("askAnswer");
  var elChat = document.getElementById("askChat");
  var elComposer = root.querySelector(".lv-composer");
  var elEmpty = document.getElementById("askEmpty");
  var elPage = document.getElementById("askPage");
  var elDocTitle = document.getElementById("askDocTitle");
  var elSuggest = document.getElementById("askSuggest");
  var elReset = document.getElementById("askReset");
  var tabs = root.querySelectorAll(".lv-stab");

  /* mocked, on-brand source documents (your own files + statute/case law) */
  var SOURCES = [
    { title: "NI Act, 1881 — Section 138", nav: "NI Act 1881 · s.138", meta: "Bare Act", lines: [
      { t: "138. Dishonour of cheque for insufficiency of funds in the account." },
      { t: "Where any cheque drawn by a person on an account maintained by him" },
      { t: "for the discharge, in whole or in part, of any debt or other liability,", hl: true },
      { t: "is returned by the bank unpaid for insufficiency of funds, such person shall be deemed to have committed an offence.", hl: true },
      { t: "Provided the cheque is presented within its period of validity…" }
    ]},
    { title: "K. Bhaskaran v. Sankaran Vaidhyan Balan", nav: "(1999) 7 SCC 510", meta: "Supreme Court", lines: [
      { t: "The offence under Section 138 is completed only with the concatenation of a number of acts." },
      { t: "Failure to pay the amount within 15 days of receipt of the notice", hl: true },
      { t: "is the offence on which the prosecution is founded.", hl: true },
      { t: "All five components must be proved to bring home the offence." }
    ]},
    { title: "Modi Cements Ltd. v. Kuchil Kumar Nandi", nav: "(1998) 3 SCC 249", meta: "Supreme Court", lines: [
      { t: "Once the cheque is drawn, issued and dishonoured," },
      { t: "a statutory presumption arises that it was for the discharge of a debt or liability.", hl: true },
      { t: "The drawer may rebut it, but the initial burden stands discharged." }
    ]},
    { title: "Cheque_Return_Memo.pdf", nav: "Cheque_Return_Memo.pdf · p.1", meta: "p.1 · your document", lines: [
      { t: "PUNJAB NATIONAL BANK — Cheque Return Memo" },
      { t: "Cheque No. 004821 · Amount ₹ 8,50,000 · Dated 12-05-2024" },
      { t: "चेक अनादरण — निधि अपर्याप्त", hl: true, dev: true },
      { t: "Cheque returned unpaid — funds insufficient", hl: true },
      { t: "Drawee: Arjun Enterprises · Branch: Bhopal, MP Nagar" }
    ]},
    { title: "Legal_Notice.pdf", nav: "Legal_Notice.pdf · p.2", meta: "p.2 · your document", lines: [
      { t: "LEGAL NOTICE under Section 138, Negotiable Instruments Act, 1881" },
      { t: "विधिक सूचना — दिनांक 30 मई 2024", hl: true, dev: true },
      { t: "Issued 30 May 2024, within 30 days of dishonour on 12 May 2024.", hl: true },
      { t: "You are called upon to pay ₹ 8,50,000 within 15 days of receipt." }
    ]}
  ];

  var mode = "doc";
  var activeSrc = null;
  var auto = null;
  var timers = [];
  var userEngaged = false;
  var followupDone = false;
  var started = false;

  function clearTimers() { timers.forEach(function (t) { clearTimeout(t); }); timers = []; }
  function killAuto() { if (auto) { auto.kill(); auto = null; } clearTimers(); }
  function esc(s) { return String(s); }
  function trunc(s, n) { return s.length > n ? s.slice(0, n - 1) + "…" : s; }

  function setActiveChips(i) {
    root.querySelectorAll(".lv-srcchip, .lv-cite").forEach(function (b) {
      b.classList.toggle("is-active", parseInt(b.getAttribute("data-src"), 10) === i);
    });
  }

  function renderPage(i) {
    var s = SOURCES[i];
    var html = '<div class="lv-page-title"><span>' + esc(s.title) + '</span><em>' + esc(s.meta) + '</em></div>';
    s.lines.forEach(function (ln) {
      var cls = "lv-pl" + (ln.hl ? " hl" : "") + (ln.dev ? " lv-pl-dev" : "");
      html += '<p class="' + cls + '">' + esc(ln.t) + "</p>";
    });
    elPage.innerHTML = html;
  }

  function renderMap(activeIdx) {
    var pos = [[72, 52], [228, 52], [72, 196], [228, 196]];
    var cx = 150, cy = 124;
    var svg = '<svg viewBox="0 0 300 248" preserveAspectRatio="xMidYMid meet" aria-hidden="true">';
    for (var k = 0; k < 4; k++) {
      var on = (k === activeIdx) ? " is-active" : "";
      svg += '<path class="lv-map-link' + on + '" d="M' + cx + ' ' + cy + ' L' + pos[k][0] + ' ' + pos[k][1] + '"/>';
    }
    svg += '<rect class="lv-map-node is-center" x="' + (cx - 52) + '" y="' + (cy - 16) + '" width="104" height="32" rx="8"/>';
    svg += '<text class="lv-map-label is-center" x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle">Your answer</text>';
    for (var j = 0; j < 4; j++) {
      var act = (j === activeIdx) ? " is-active" : "";
      var x = pos[j][0], y = pos[j][1];
      svg += '<rect class="lv-map-node' + act + '" x="' + (x - 60) + '" y="' + (y - 15) + '" width="120" height="30" rx="7"/>';
      svg += '<text class="lv-map-label' + act + '" x="' + x + '" y="' + (y + 3) + '" text-anchor="middle">' + esc(trunc(SOURCES[j].nav, 22)) + '</text>';
    }
    svg += "</svg>";
    elPage.innerHTML = '<div class="lv-map">' + svg + "</div>";
  }

  function openSource(i, doAnimate) {
    activeSrc = i;
    setActiveChips(i);
    elEmpty.hidden = true;
    elPage.hidden = false;
    if (mode === "map") {
      renderMap(i >= 0 && i <= 3 ? i : -1);
      if (doAnimate && hasGSAP) gsap.fromTo(elPage, { opacity: 0 }, { opacity: 1, duration: 0.4 });
      return;
    }
    renderPage(i);
    if (elDocTitle) elDocTitle.textContent = SOURCES[i].nav;
    var hls = elPage.querySelectorAll(".lv-pl.hl");
    if (doAnimate && hasGSAP) {
      gsap.fromTo(elPage, { opacity: 0, x: 16 }, { opacity: 1, x: 0, duration: 0.45, ease: "power3.out" });
      gsap.fromTo(elPage.querySelectorAll(".lv-pl"), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.05, ease: "power2.out", delay: 0.05 });
      timers.push(setTimeout(function () { hls.forEach(function (h) { h.classList.add("is-lit"); }); }, 430));
    } else {
      hls.forEach(function (h) { h.classList.add("is-lit"); });
    }
  }

  function ensureAnswerShown() {
    if (elThinking) elThinking.hidden = true;
    if (elAnswer) elAnswer.hidden = false;
  }

  function wireChip(b) {
    b.addEventListener("click", function () {
      userEngaged = true;
      killAuto();
      ensureAnswerShown();
      root.classList.add("is-done");
      openSource(parseInt(b.getAttribute("data-src"), 10), animate);
    });
  }
  root.querySelectorAll(".lv-srcchip, .lv-cite").forEach(wireChip);

  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      tabs.forEach(function (x) { x.classList.remove("is-active"); });
      t.classList.add("is-active");
      mode = t.getAttribute("data-mode");
      if (activeSrc != null) { openSource(activeSrc, false); }
      else if (mode === "map") { elEmpty.hidden = true; elPage.hidden = false; renderMap(-1); }
      else { elPage.hidden = true; elEmpty.hidden = false; }
    });
  });

  function playFollowup() {
    userEngaged = true;
    killAuto();
    ensureAnswerShown();
    root.classList.add("is-done");
    if (followupDone) { openSource(4, animate); return; }
    followupDone = true;

    var wrap = document.createElement("div");
    wrap.className = "lv-followup";
    wrap.style.display = "contents";
    wrap.innerHTML =
      '<div class="lv-msg lv-msg-user lv-line"><div class="lv-bubble-user">When was the statutory notice sent?</div><span class="lv-avatar lv-avatar-user">PJ</span></div>' +
      '<div class="lv-msg lv-msg-ai lv-line"><span class="lv-avatar lv-avatar-ai"><img src="Assets/LawVrikshLOGO.png" alt="" /></span>' +
        '<div class="lv-answer"><p class="lv-line">A statutory demand notice was sent on <b>30 May 2024</b>, within 30 days of the cheque’s dishonour on 12 May 2024 — satisfying ingredient&nbsp;3.</p>' +
        '<div class="lv-sources lv-line"><span class="lv-sources-label">Sources (1)</span><div class="lv-source-chips">' +
        '<button class="lv-srcchip is-doc" data-src="4"><span>5</span>Legal_Notice.pdf</button></div></div>' +
        '<p class="lv-trust lv-line"><svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M7 1.5 11.5 3.2v3.4c0 2.7-1.9 4.6-4.5 5.4C4.4 11.2 2.5 9.3 2.5 6.6V3.2L7 1.5Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg> Prepared for review — verify before relying.</p></div></div>';
    elChat.insertBefore(wrap, elComposer);
    wrap.querySelectorAll(".lv-srcchip, .lv-cite").forEach(wireChip);

    if (animate) {
      gsap.fromTo(wrap.querySelectorAll(".lv-line"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.07, ease: "power3.out" });
      timers.push(setTimeout(function () { openSource(4, true); }, 700));
    } else {
      openSource(4, false);
    }
  }
  if (elSuggest) elSuggest.addEventListener("click", playFollowup);

  function removeFollowup() {
    var f = root.querySelector(".lv-followup");
    if (f) f.parentNode.removeChild(f);
    followupDone = false;
  }

  function resetViewer() {
    activeSrc = null;
    setActiveChips(-1);
    elPage.hidden = true;
    elEmpty.hidden = false;
    mode = "doc";
    tabs.forEach(function (x) { x.classList.toggle("is-active", x.getAttribute("data-mode") === "doc"); });
  }

  function start() {
    killAuto();
    removeFollowup();
    resetViewer();
    root.classList.remove("is-done");

    if (!animate) {
      ensureAnswerShown();
      openSource(3, false);
      root.classList.add("is-done");
      return;
    }

    elAnswer.hidden = true;
    elThinking.hidden = false;
    /* clear any prior inline opacity from earlier loops */
    gsap.set("#askAnswer .lv-line", { clearProps: "all" });

    auto = gsap.timeline();
    auto
      .fromTo("#askUser", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" })
      .fromTo("#askThinking", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.35 }, "-=0.1")
      .add(function () { elThinking.hidden = true; elAnswer.hidden = false; }, "+=1.3")
      .fromTo("#askAnswer .lv-line", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.07, ease: "power3.out" })
      .add(function () { if (!userEngaged) openSource(3, true); }, "+=0.4")
      .add(function () { root.classList.add("is-done"); }, "+=0.3")
      .to({}, { duration: 4.8 });

    auto.eventCallback("onComplete", function () {
      if (!userEngaged) start();
    });
  }

  elReset.addEventListener("click", function () {
    userEngaged = false;
    start();
  });

  function firstStart() {
    if (started) return;
    started = true;
    if (animate) { timers.push(setTimeout(start, 1500)); }
    else { start(); }
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { firstStart(); io.disconnect(); } });
    }, { threshold: 0.25 });
    io.observe(root);
  } else {
    firstStart();
  }
})();
