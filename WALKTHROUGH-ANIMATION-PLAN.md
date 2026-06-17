# LawVriksh Hero Walkthrough — Animation & Cohesion Plan

> Goal: turn the 6-beat hero walkthrough from a "correct-but-static slideshow" into a
> live, **watch-the-system-think** product tour where each step visibly executes and
> the beats flow into one another. UI replication stays; we add the *act* of working.

---

## The beats (direction — design is open)

**Beat 1 — Upload a document**
- *What's happening:* The lawyer brings a real case file in — e.g. a scanned, stamped court order or FIR — either directly into a matter or into the Personal Database, with the option to extract facts and link it to a matter in the same step.
- *Why it matters:* The case file is the raw material. This is where the product earns trust — it works on messy, scanned, real-world documents.

**Beat 2 — LawVriksh reads and verifies it (OCR + review)**
- *What's happening:* The document is read automatically, even scanned/handwritten/Hindi pages. Each page is classified by script type; every extracted value gets a confidence score; low-confidence values become issues ranked by severity (Critical / Important / Minor). The lawyer reviews critical issues, corrects, and approves.
- *Why it matters:* **Nothing enters the knowledge base unless it's verified.** This quality gate is what makes the AI trustworthy — show it, don't hide it.

**Beat 3 — The document powers a matter**
- *What's happening:* The verified document is linked to a matter (created with name, type, parties, court, stage, status). The lawyer lands in the **matter overview** — the "war room" for that one case.
- *Why it matters:* A matter is the home for one case; everything for that case lives here. Status (can it move?) and stage (where in the lifecycle?) are separate on purpose.

**Beat 4 — Facts get extracted into the matter's fact memory**
- *What's happening:* Because the document is now linked to a matter, LawVriksh extracts the key facts (parties, sections, dates, FIR numbers, amounts) into that matter's own private fact database. Each fact keeps its source citation + confidence, and facts are mapped into a relationship graph. The lawyer can review this memory (verify facts, resolve contradictions, see a chronology timeline).
- *Why it matters:* This is the "clever part" — extraction is triggered by *linkage*, facts live per-matter, and the graph is what lets the AI answer relationship questions instead of just searching text.

**Beat 5 — Ask a question, get a cited answer**
- *What's happening:* On the Ask page, the lawyer sets a scope (all matters / this matter / Personal Database) and asks a question about the case. The answer is grounded and cited — it traverses the matter's fact graph and traces back to the exact document + passage. Clicking a citation opens the source at the cited line. It honestly refuses parts that would need outside opinion.
- *Why it matters:* "Every answer shows its source — your documents, not the internet." This is the core differentiator.

**Beat 6 — Generate a draft from verified facts**
- *What's happening:* The lawyer switches to draft mode: gives a prompt, picks a language and template; because the matter has verified facts, generation uses them automatically. The draft arrives review-ready in the draft writing workspace, where claims are source-linked, Quick Fill drops in structured facts, Magic Fill writes narrative content (clearly marking AI-unverified text), and Analysis flags outdated statutes (IPC → BNS), logic gaps, and compliance issues.
- *Why it matters:* "Drafts arrive prepared. Your judgment stays in charge." The work product is built on the verified case memory, not generic text.

---

## 1. Diagnosis — why it currently feels like a slideshow

Three root causes, not one:

1. **Each beat has one micro-interaction, not a choreography.** The cursor moves once, clicks once, one thing toggles. There's no depiction of the *system doing work* — no extraction, no generation, no thinking. Static-but-correct UI + a single click = a slide.
2. **The screens are causally disconnected.** Beat N ends, crossfade, Beat N+1 begins fresh. Nothing visibly *carries over*, so the viewer perceives 6 separate product screenshots, not a flow.
3. **No visual vocabulary for "the system is working."** We show *end states* (a verified fact, a filled draft) but never the *act* (the fact being extracted, the draft being generated). The product's whole pitch — "it reads, verifies, extracts, reasons, drafts" — is exactly the part we're hiding.

The fix is three pillars: **(A)** a reusable "system-thinking" animation toolkit, **(B)** a real per-beat choreography that shows work happening, **(C)** continuity between beats via hand-offs + one golden thread.

---

## 2. Pillar A — a "system thinking" animation toolkit (build once, reuse everywhere)

Define a small shared kit so all 6 beats feel like one product breathing. CSS classes + a few JS helpers in `walkthrough.js`:

| Primitive | What it does | Used in |
|---|---|---|
| `wt-thinking` | LawVriksh logo + shimmer/dots "working" indicator (generalize the existing `.wt-ask-thinking`) | 4 (extracting), 6 (generating), 5 (answering) |
| `streamText()` | reveals text word-by-word (fade-up) | 5 answer, 6 draft body |
| `countUp()` | rolls a number A→B via rAF | 3 metrics/completion, 4 KPIs, 2 confidence |
| `populateRows()` | staggered slide/fade-in of a list | 3 tasks/docs, 4 facts/timeline, 2 issues |
| `flyGhost()` | animates a ghost chip from element A→B over an overlay | all 5 transitions |
| `wt-confidence` | a meter filling to N% | 2 OCR values, 4 fact confidence |
| `wt-progress` | determinate bar/ring filling | 3 completion 75%, 6 generation |
| `wt-pulse` | attention pulse on the element being acted on | every beat's focal element |
| `wt-scan` | scan beam (already exists in OCR) | 2 |

**Cursor gets two modes.** Introduce a per-step `mode`:
- `mode:'user'` → cursor visible, moves + clicks (a human action).
- `mode:'system'` → cursor **hidden/resting**, the UI animates itself (the *product* working).

This single distinction is what sells "the system is thinking" vs "the user clicked."

---

## 3. Pillar B — per-beat choreography (storyboards)

Each beat becomes a 6–10 step sequence. `(S)` = system animates, `(U)` = cursor acts. The existing engine (`script(i)` → `seq` of `{wait,do}` run by `runSeq`) supports this — the sequences just need to be ~3× longer and backed by the toolkit.

### Beat 1 — Upload *(currently OK, light polish)*
1. (U) cursor drags FIR file onto dropzone → zone goes "hot."
2. (S) file card appears; "validating · PDF · 2.4 MB" tick.
3. (U) toggle **Extract Facts** (tooltip foreshadows beat 4).
4. (U) click **Upload 1 File** → modal closes.
5. (S) new row slides into the table, status **Processing** + spinner, inline "Queued for reading…"
6. → hand-off: the row lifts toward the OCR viewer.

### Beat 2 — OCR + Verify *(enhance)*
1. (S) the flown-in file becomes the scanned page; scan beam sweeps.
2. (S) as the beam passes, each field gets a **confidence chip counting up** (FIR 99%, Section 97%, **Arrest 86%**); "Hindi · Printed · 98%" badge appears.
3. (S) Issue Queue **populates** 3 issues ranked Critical/Important/Minor.
4. (U) open the **Arrest date** issue (the golden-thread fact).
5. (S) "Your correction" field **types** `15-03-2024`.
6. (U) **Apply Correction & Next** → issue → green/Approved, thumbnail dot green.
7. (S) "Page approved — entering knowledge base" cue (shows the quality gate).
8. → hand-off: approved doc collapses into a matter card.

### Beat 3 — Matter Overview *(BIG fix: assemble the war room)*
1. (S) brief "Creating matter…" → doc card lands as the title block.
2. (S) **staggered assembly**: title/pills → header cards (Blocking issue, Next Hearing) → task rows populate one-by-one.
3. (S) right rail comes alive: Active-Draft completion **ring fills 0→75%**, Linked Docs **0→4**; Matter Metrics **count up** (Docs 0→8, Needs Attention 0→5, Open Tasks 0→67%).
4. (S) Linked-Documents rows slide in; the FIR row **pulses** "Linked to active draft"; OCR-issue badges count up.
5. (U) cursor hovers **Blocking issue** (tooltip: "Custody timeline needs verified arrest date") — sets up beat 4.
6. → hand-off: the Fact-Memory badge expands into Memory Review.

> Replaces the current "cursor clicks the Overview tab and stops."

### Beat 4 — Facts / Memory Review *(BIG fix: extraction + verify)*
1. (S) `wt-thinking`: "Extracting facts from FIR_127_2024…" — extraction triggered **by linkage** (the clever part, stated visually).
2. (S) facts **stream into the list** one-by-one, each with type + **confidence chip counting up** (Accused 0.98, Section 0.95, FIR No 0.92, **Arrest 0.74 ← amber**); KPIs count up (86 / 12 / 3 / 9).
3. (S) *(optional, high-impact)* a mini **relationship graph** draws — nodes connect (Accused→FIR→Arrest→Hearing).
4. (S) the **timeline builds** in date order; the 28-Mar witness entry flags **red — conflict detected**.
5. (S) focal fact = the golden-thread **Arrest date**, two source snippets (FIR + Charge Sheet) both highlight `15.03.2024`; a **corroboration link** draws between them.
6. (U) **Approve** → amber→green, Status Verified, timeline dot green, Needs-Review KPI ticks 12→11.
7. → hand-off: the verified fact chip flies into the Ask composer.

### Beat 5 — Ask *(enhance)*
1. (S) the fact chip lands as `@context: Arrest date`; scope shows "This matter."
2. (U) the question **types** into the input → send.
3. (S) thinking dots → "traversing fact graph" (1–2 nodes light) → **answer streams in word-by-word**; citations `[FIR p.1] [Order p.1]` pop in as written.
4. (U) click `[FIR p.1]` → source panel opens, passage highlights, **a connector line traces** citation → passage.
5. (S) the honest-refusal line emphasized.
6. → hand-off: the cited claim flies into the draft.

### Beat 6 — Draft *(BIG fix: show generation)*
1. (S) `wt-progress`: "Generating from 14 verified facts…" with template/language pills.
2. (S) the **draft builds**: title types → body paragraphs **stream in** (the predefined bail-application text — currently it just appears; now it writes itself).
3. (S) **Quick Fill**: the colored `{{placeholders}}` resolve to real values, each with a source chip (verified facts dropping in).
4. (S) **Magic Fill**: one narrative sentence types itself, tagged `[AI · unverified]`.
5. (S) **Analysis flags appear one-by-one**: "§302 IPC → §103 BNS" (red), "Logic gap — custody duration" (amber), "§57 CrPC compliant & sourced" (green).
6. (U) hover a source-linked claim → tooltip shows **FIR p.1** — closing the golden thread.
7. End cue: "Draft ready for review · built on verified facts."

---

## 4. Pillar C — continuity (the part that's missing most)

**The golden thread.** Follow **one fact — the arrest date 15-03-2024** — through all six beats, always in the same orange highlight: uploaded (1) → OCR-corrected (2) → flagged on the matter (3) → extracted & verified (4) → cited in the answer (5) → a sourced line in the draft (6). One object the eye can track end-to-end is what turns 6 screens into 1 story.

**Five hand-off transitions.** Replace the plain crossfade with a ~0.6s `flyGhost` over a shared overlay so the subject of beat N visibly travels into beat N+1:

| Transition | Flies | From → To |
|---|---|---|
| 1→2 | FIR row | table → OCR page |
| 2→3 | approved doc | viewer → matter title |
| 3→4 | fact-memory badge | overview → Memory Review |
| 4→5 | verified fact chip | fact card → Ask context |
| 5→6 | cited claim | answer → draft sentence |

---

## 5. Controller changes required (`walkthrough.js`)

The sequencing engine is fine; it's under-used. Concrete changes:

- **Step model:** extend `{wait, do}` → `{wait, do, mode}`; `runSeq` toggles cursor visibility by `mode`.
- **New helpers:** `countUp`, `streamText`, `populateRows`, `flyGhost` (+ optional `drawGraph`). All gen-guarded and cancelled on beat change (no leaked rAF/timeouts).
- **Beat duration derived from the script** (sum of waits + tail dwell) instead of the fixed `BEATS[i].dur`, so a beat never advances mid-animation.
- **Transition layer:** one absolutely-positioned, `pointer-events:none` overlay in `.wt-stage` for fly ghosts; `go()` runs `transitionInto(i)` only on sequential auto-advance (skip on manual scrub & reduced motion).
- **`applyFinal(i)` must render the full *end* state** of each richer beat (all rows populated, numbers final, text fully shown) — this is what manual scrub and reduced-motion fall back to.
- **Keep intact:** gen-based invalidation, IntersectionObserver gating, hover/idle hand-off to the user, the controls.

---

## 6. Pacing (tunable)

Richer beats need more dwell. Target ~**60–70s** full loop:

| Beat | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Target | 9s | 12s | 11s | 13s | 11s | 13s |

Transitions ~0.6s each. The "system" steps deliberately pause so the work *reads* as work.

---

## 7. Implementation phases (each shippable + verifiable)

- **Phase 0 — Foundation:** toolkit helpers + CSS primitives, step `mode`, transition overlay, `applyFinal` upgrades. No visible change yet.
- **Phase 1 — Biggest gaps:** Beat 3 assembly + Beat 6 generation (highest impact on the complaint).
- **Phase 2 — The clever part:** Beat 4 extraction (+ optional graph) + Beat 5 streaming/trace-back.
- **Phase 3 — Glue:** the 5 hand-offs + golden-thread highlight reuse + Beat 1/2 polish.
- **Phase 4 — Finish:** pacing tune, reduced-motion final states, perf pass, verify each beat in preview + mobile.

---

## 8. Gotchas to respect (from this codebase)

- **No `backdrop-filter: blur`** — it hangs the preview screenshot tool; use opacity/shadow for depth.
- **Reduced motion must short-circuit everything** to the final state (the existing pattern).
- **Transforms/opacity only**; cancel count-ups/streams on gen change to avoid leaks; fly-ghosts must be `pointer-events:none`.
- **Verification is harder now** — the screenshot tool renders ~640px and autoplay stalls captures, so we verify mid-animation via DOM-state checks + a few scrubbed key frames, not live motion.
- **The graph (Beat 4) is the one high-effort/high-risk item** — treat it as progressive enhancement; the beat works without it.

---

## 9. Decisions to confirm before building

1. **Loop length:** is ~60–70s acceptable for the hero, or keep it ~50s and trim the lighter beats?
2. **Relationship graph in Beat 4:** include it (most "wow," most effort) or ship v1 without and add later?
3. **Streaming style:** word-by-word fade (cheap, robust — recommended) vs character-typing (more alive, heavier)?
4. **"Thinking" labels:** explicit text cues ("Traversing fact graph…", "Extracting facts…") or purely visual?

---

## Reference — current implementation (as of this plan)

- Files: `index.html` (markup, `#wtDemo`), `css/walkthrough.css`, `js/walkthrough.js` (self-contained IIFE).
- 6 beats; screen indices in JS: `0` upload (Personal DB), `1` OCR, `2` matter overview, `3` memory review (`factVerify`), `4` ask, `5` draft (`draftFill`). Class names: `.wt-s1, .wt-s2, .wt-s3, .wt-s4, .wt-s6` (ask), `.wt-s7` (draft).
- Matter throughout: **State vs Ramesh Kumar** (FIR 127/2024, arrest 15-03-2024, §302 IPC→§103 BNS, Sessions Court Bhopal).
- Sequencing today: `script(i, myGen)` returns a `seq` of `{wait, do}` executed by `runSeq`; autoplay advance via `advanceTimer` using fixed `BEATS[i].dur`; `applyFinal(i)`/`resetBeat(i)` handle reduced-motion + manual scrub; cursor driven by `moveCursorTo`/`pressCursor`.
