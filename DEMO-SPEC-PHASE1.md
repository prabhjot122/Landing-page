# LawVriksh — Interactive Landing Demos · Phase 1 (Recon + Spec)

> **Status:** Phase 1 deliverable. No demo code written yet. Awaiting approval + two decisions (see §2) before Phase 2.

---

## 1. Recon summary

### 1.1 The single most important finding: two separate codebases

| | **Marketing landing page** | **Product app (the real SaaS UI)** |
|---|---|---|
| Location | `D:\Landing-page\` (index/product/enterprise.html) | `D:\Landing-page\Frontend-Migration\` |
| Repo | Not a git repo (loose static files) | Own git repo `Law-Vriksh/Frontend-Migration`, branch `main` |
| Stack | Static **HTML/CSS/JS**, **no build step**, GSAP via CDN | **Next.js 16 · React 19 · TypeScript · Tailwind v4 · shadcn/ui** |
| Theme | Cream `#f6efe2` · accent **`#C44F1A`** · Instrument Serif + Manrope | shadcn neutral (grayscale) · accent **`#D96200`** · Inter + NyghtSerif |
| Marketing route in app? | — | **None.** `app/page.tsx` = `redirect('/login')` |

The brief assumes I'm "working inside the frontend repo and reusing its components for the landing page." In reality the landing page is a **separate, build-less static site** with a **different design system** from the product. The product's live screens are also deeply wired to React Query, Zustand auth stores, contexts, react-pdf workers, TipTap, etc. — they cannot be dropped into a static page, and even inside React they can't run offline without significant decoupling.

**Consequence:** every demo will be a *new, self-contained component* that faithfully **replicates the product's design system** (not a literal import of the live wired screens). The open question is only *what technology* it's built in and *which visual language* it wears — see §2.

### 1.2 Product design system (what the demos must look like)

Pulled from `Frontend-Migration/src/app/globals.css`, `tailwind.config.ts`, `components.json`, and component source:

- **Tailwind v4** with CSS-variable tokens; **shadcn/ui** style `radix-nova`, base color `neutral`, icon library **lucide-react** (+ `react-icons`).
- **Brand accent — orange `#D96200`** (checkbox checked state, source-link icons, "in-use" highlights, drafting stage, blocking severity). This is the product's real accent — close to but *not* the landing's `#C44F1A`.
- **Structural palette (shadcn neutral, oklch):** `--background` white, `--foreground` near-black, `--muted`/`--border` light grays. Tables use `#667085` text, `#EAECF0` row borders, `#FCFCFD` header fill.
- **Typography:** **Inter** for dense UI (tables/badges pinned to `font-['Inter']`, 11.5–13px, weight 400–500); **NyghtSerif** (Light / LightItalic / MediumItalic, in `public/assets/fonts/`) for serif display.
- **Status pills** (from `MatterDetailView.tsx`): Active `bg-[#ECFDF3] text-[#037847]` + green dot; On-Hold yellow; Blocked red; Closed gray — rounded ~15px, Inter 11.5px/500, 6px leading dot.
- **Stage pills:** Drafting `bg-[#FFF7ED] text-[#D96200]`, Analysis blue, Ready-for-filing purple, Filed emerald, Docs-collected indigo, New slate.
- **Blocking-severity cards:** green `#F0FDF4`, amber `#FFFBEB`, red `#FEF2F2` with matching borders.
- **Tag pills** (`databaseDummyData.ts`): `bg-orange-50/text-orange-600`, green/purple/pink variants.
- **Primitives available** (`components/ui/`): `button` (variants default/outline/secondary/ghost/destructive/link; sizes xs–lg + icon), `badge` (default/secondary/success/warning/error/outline), `card`, `table`, `sidebar`, `tooltip`, `popover`, `dialog`, `dropdown-menu`, `tabs`/`toolbar`, `avatar`, `skeleton`, `checkbox`, `select`, `command`, custom modals + `Loader`/`VideoLoader`.
- **Animation:** **Framer Motion** *and* **GSAP** both in the app; the product already animates Ask/Draft with GSAP `power3.out` (e.g. `AskChatBlock.tsx`). Landing page is GSAP + ScrollTrigger. Easing convention `cubic-bezier(0.16,1,0.3,1)` is shared by both.

### 1.3 Real screens inventory (the source material for demos)

- **Matter Overview "war room"** — `components/matter/detail/` (`MatterDetailView`, `DetailLeftSidebar`, `DetailMainContent`, `DetailRightSidebar`, `DetailDocumentsContent`, `DetailDraftContent`). Status/stage chips, blocking-issue + next-hearing cards, tasks, linked docs, right rail (active draft / next actions / recall / metrics).
- **Ask (grounded Q&A)** — `components/professional/dashboard/` (`AskChatBlock`, `DashboardAskSection`, `ChatInputBox`, `ActiveChat`, `CitationMap`, `SourcePdfViewer`). **This is the source-linking signature:** AI answer → "Sources (N)" clickable chips → `onSourceClick` opens `SourcePdfViewer` (modes: `citationMap` ↔ `pdfViewer`) and highlights the cited passage. Real legal content already mocked (Section 138 NI Act + real case citations).
- **OCR / Document Verifier** — `components/review-queue/` (`OcrReviewMainContent`, `OcrReviewIssueSidebar`, `ReviewQueueTable`, `ProcessingProgressCell`). react-pdf pages, page-thumbnail rail, bounding-box overlays (`ocrBoundingBoxToPercentStyle`), severity-tiered issues, per-page approve, red/green page states.
- **Draft editor** — `components/writing-section/` + `components/tiptap/` (TipTap-based: `FactHoverCard`, `CitePopupCard`, `FactsAnalysis`, `ArgumentAnalysis`, `DiffReviewPanel`, `DraftChatFlow`, analysis sidebar tabs). Quick Fill / Magic Fill / Cite / Checks all present.
- **Personal DB / Recall** — `components/professional/database/` (`DatabaseTable`, `DatabaseManager`, `LinkDocumentToMatterDialog`, `ReferencePdfViewer`, `databaseDummyData.ts` with 24 on-brand fixtures).
- **Fact graph** — `CitationMap.tsx` uses **`@xyflow/react`** (React Flow) — the entity/source map.

### 1.4 Existing assets I can reuse for fixtures

- `databaseDummyData.ts` — 24 real-feeling matters/files: *Rahul Sharma vs State*, *ABC Builders vs XYZ Corp*, *Greenfield Land Dispute*, *Arjun Enterprises*, *State of MP vs Unknown*, *Kapoor Family Estate*; statuses Processing/Needs Attention/Ready; orange tags.
- `AskChatBlock.tsx` — a fully-written grounded answer (Section 138 NI Act, 6 ingredients, 4 case-law sources).
- Brand assets: `tree.svg` (the LawVriksh mark used as the AI avatar), `LawvrikshNewLogo.png`, sample PDFs, NyghtSerif fonts.

### 1.5 Constraints confirmed

- Demos must be **offline / mocked / no API / no auth** (the live screens depend on all three).
- Landing page currently has **no bundler** — any React approach introduces a build step there.
- Respect `prefers-reduced-motion` (both codebases already branch on it).

---

## 2. Two decisions I need before Phase 2

These are genuine forks that change the entire build. My recommendation is marked, but this is your call.

### Decision A — Build technology / where demos live
- **A1. Vanilla JS in the existing static landing page (recommended for speed).** Re-implement each demo in HTML/CSS/JS, *porting the product's tokens* (`#D96200`, Inter, pill styles, layouts) into the landing CSS. Zero new toolchain, drops straight into index/product/enterprise.html, guaranteed offline. Cost: no literal React component reuse (honors the design system, not the component code).
- **A2. React "islands" bundled into the static page.** Author demos in React reusing real `ui/` primitives + tokens, build with Vite, mount onto `<div>`s in the static HTML. True primitive reuse; adds a build step to the landing page.
- **A3. Migrate the landing page into the Next app** as a `/` marketing route and reuse components directly. Highest fidelity; biggest scope (the cream design system becomes a marketing theme in-app, and the static site is retired).

### Decision B — Visual language of the demos
- **B1. Product-faithful (recommended).** Demos look exactly like the real app (white dashboard, neutral grays, `#D96200`, Inter) shown inside a subtle cream "device frame" — the Linear/Cursor approach: a real window into the product. Satisfies the brief's "indistinguishable from the real app."
- **B2. Landing-harmonized.** Demos wear cream + Instrument Serif chrome to blend in. Blends visually but reads as a mockup, not the product — works against the brief's core rule.

> My default if you just say "proceed": **A1 + B1** — vanilla demos on the current static page, styled to be visually indistinguishable from the product (orange/Inter/pills), each framed in a light cream bezel so it sits naturally in the landing flow.

---

## 3. Recommended demos

Focused set — one flagship + three feature demos — rather than one per promise. Each lands a single idea and reuses the product design system.

| # | Demo | Fidelity | Landing promise it serves | Replaces / upgrades |
|---|------|----------|---------------------------|---------------------|
| 1 | **Source-Linked Ask** (flagship) | Full | *"Every answer shows its source — your documents, not the internet."* + hero *"trusted case intelligence"* | The hero's current dummy "demo" |
| 2 | **Scanned Order → Fact Notes** | Medium | *"A scanned order becomes fact notes in minutes."* + *"Works in Hindi."* | OCR feature section |
| 3 | **Drafting on Rails** | Medium | *"Drafts arrive prepared. Your judgment stays in charge."* | Drafting feature section |
| 4 | **Matter War-Room** | Light | *"Find any document, fact, draft, or deadline in seconds."* | Intelligence / "find anything" section |

**Deferred (not in first build, rationale):** *Recall / "From your past cases"* (strong, but overlaps the War-Room right-rail — fold in later); *Fact-graph (xyflow)* (highest build cost, best as a phase-3 showpiece); *Enterprise/Circulars* (B2B, lower marketing leverage than the four above).

The **source-linking motif** is the spine: it is the literal mechanic of demo 1, the payoff of demo 2 (facts carry `FIR p.1` chips), and present in demo 3 (claims get `Cite` chips) and demo 4 (every count drills to a source).

---

## 4. Demo specs (§7 format)

### Demo 1 — Source-Linked Ask  ·  FLAGSHIP / full fidelity

1. **Single idea:** Ask a question about *your own matter* → get a grounded answer whose every claim carries a source chip → click the chip → the source document opens and the **exact cited passage lights up** (English + Hindi). Promise: *"Every answer shows its source — your documents, not the internet."*
2. **Layout** (reusing real patterns from `AskChatBlock.tsx` + `SourcePdfViewer.tsx`): split panel inside a cream device bezel.
   - *Left — chat column:* matter scope chip (`All Matters ▸ Arjun Enterprises`), user bubble (white, `outline-gray-200`, asymmetric radii, Inter 13px) with `PJ` amber avatar; AI bubble with `tree.svg` avatar in `border-orange-200` ring, answer text Inter 13px `text-gray-700`, a numbered ingredient list, then a **"Sources (4)"** row of clickable chips.
   - *Right — source viewer:* `SourcePdfViewer`-style header with mode toggle (`Citation Map` / `Document`), a mocked PDF "page" (styled div, **not** react-pdf) with the cited passage wrapped in an animated `#D96200` highlight; page nav chevrons.
3. **Mock fixtures:** Matter *Arjun Enterprises* (cheque-bounce). Question: *"What must I prove for a Section 138 NI Act offence?"* Answer = the 6 ingredients already in `AskChatBlock.tsx`. Sources: ① `NI Act 1881 — s.138` ② `K. Bhaskaran v. Sankaran Vaidhyan` ③ `Modi Cements Ltd. v. Kuchil Kumar` ④ `Cheque_Return_Memo.pdf · p.1`. Bilingual passage in source ④: *"चेक अनादरण — निधि अपर्याप्त / Cheque returned — funds insufficient"*. Secondary canned question: *"When was the statutory notice sent?"* → answer *"30 May 2024"* with chip `Legal_Notice.pdf · p.2`.
4. **Interaction script:**
   - *Idle autoplay:* prompt types in (constrained), 1.5s "thinking" shimmer, answer streams line-by-line, source chips pop in staggered; after ~1.2s a "ghost cursor" clicks source ④, right panel slides in, passage highlight sweeps. Holds ~3s, soft reset, loops.
   - *User-driven:* user may click any source chip (opens/【highlights that passage), toggle Citation Map/Document, or pick the 2nd canned question from a chip rail. A small ↻ reset restarts the loop.
   - On rails: free-text input is decorative/constrained to the canned question (typing snaps to it) so it never returns an empty/wrong answer.
5. **Animation beats** (GSAP, `cubic-bezier(0.16,1,0.3,1)`): prompt fade/`y:20→0` 0.5s → thinking dots 1.5s → answer lines stagger 0.06s → source chips stagger 0.08s → ghost-click → right panel `x` slide 0.5s → highlight `scaleX 0→1` 0.6s + faint flash. **Reduced motion:** no typing/stream/slide — answer + highlighted passage render in final state immediately; ↻ still works.
6. **States:** default (chat only, viewer empty "Select a source to view"), thinking (shimmer), streaming (partial answer + caret), active (a source chip selected → its passage highlighted), done (full answer + "Prepared for review · verify before relying" trust footer), reset.
7. **Reuse vs new:** *Reuse* — answer copy & source list from `AskChatBlock.tsx`, avatar `tree.svg`, badge/pill + button token styles, `#D96200` highlight. *New* — the mocked PDF "page" (avoid react-pdf/pdf.js weight), the ghost-cursor + highlight choreography, scope chip rail.
8. **Responsive:** desktop = side-by-side; **mobile** = single column, source viewer opens as a sheet/accordion *below* the tapped chip (passage still highlights); autoplay still runs, lighter.

### Demo 2 — Scanned Order → Fact Notes  ·  medium fidelity

1. **Single idea:** a messy scanned bilingual court order is read, page-by-page, with confidence + a flagged issue you verify, and becomes **source-cited fact notes**. Promise: *"A scanned order becomes fact notes in minutes"* + *"Works in Hindi."*
2. **Layout** (from `OcrReviewMainContent.tsx`): left page-thumbnail rail (orange selected outline, red/green issue dots); center the "scanned page" (mocked) with a moving scan line and bounding-box overlays; right issue/fact panel. Stage chips along the top: `Detect script ▸ OCR ▸ Verify ▸ Extract facts`.
3. **Mock fixtures:** doc `Sessions_Order_127.pdf`, *State vs Ramesh Kumar*. Page 1 detected **Printed · Hindi**, page 2 **Handwritten · Mixed**. Bilingual snippets: `धारा 302 IPC`, `आदेश दिनांक 15-03-2024`, `FIR नंबर 123/2024`. One low-confidence token (`गिरफ्तारी` 86%) raised as an issue. Extracted facts: *Accused — Ramesh Kumar* `p.1`, *Section — 302 IPC* `p.1`, *Arrest date — 15 Mar 2024* `p.2 (verified)`.
4. **Interaction script:** *Idle* — scan line sweeps page 1, script badge flips to `Hindi · 98%`, boxes draw around detected text, one box pulses amber (issue). Ghost-click the issue → side panel shows OCR guess vs correction → "Approve" → box turns green, a fact row animates into the right panel with its `p.1` source chip. Advances to page 2, repeats for the arrest date, then "Facts extracted (3)". *User-driven:* click thumbnails, click a box to inspect, Approve/Edit the issue. Reset loops.
5. **Animation beats:** scan line `top 0→100%` 0.9s `power1.inOut` (mirrors hero demo) → boxes `scale/opacity` stagger → amber pulse `yoyo` → on approve, box border green + fact row `y:14→0`. **Reduced motion:** show page already-scanned with boxes + extracted facts in final state.
6. **States:** detecting, scanning, issue-flagged (amber), verifying (panel open), approved (green), extracted (facts list), done banner *"Nothing enters the knowledge base unverified."*
7. **Reuse vs new:** *Reuse* — thumbnail/selected-outline pattern, red/green dot logic, bounding-box `%` positioning, fact-chip styling. *New* — mocked scanned-page background (image or styled div, not react-pdf), scan-line + box choreography.
8. **Responsive:** desktop 3-pane; mobile = page on top, facts/issue panel stacked below, thumbnail rail becomes a horizontal strip.

### Demo 3 — Drafting on Rails  ·  medium fidelity

1. **Single idea:** drafting runs through *visible checkpoints* over the matter's own facts and produces a review-ready draft where uncertain claims stay marked `[AI]` and citable claims get a **`Cite` chip back to the source** — AI prepares, the lawyer stays in charge. Promise: *"Drafts arrive prepared. Your judgment stays in charge."*
2. **Layout** (from `DraftChatFlow.tsx` + `writing-section`): left checkpoint stepper (`Read context → Extract facts → Build outline → Draft arguments → Format`), center a TipTap-style document surface, right a Checks/readiness panel + Quick Fill chips.
3. **Mock fixtures:** draft *Bail Application — State vs Ramesh Kumar*. A drafted paragraph cites *Section 302 IPC* (chip `Order p.1`) and *arrest on 15 Mar 2024* (chip `FIR p.2`); one clause shows an `[AI]` token ("…custody exceeding [AI: duration]") awaiting confirmation. Checks: `Facts linked 4/5 · Citations 3 · 1 unresolved [AI]`.
4. **Interaction script:** *Idle* — checkpoints tick green in sequence with a streaming line under each; the paragraph types in; `Cite` chips attach to two claims; the `[AI]` token pulses; Checks panel counts up to `4/5`. *User-driven:* hover a `Cite` chip → `FactHoverCard`-style popover shows the source line; click the `[AI]` token → resolve menu (decorative). Reset loops.
5. **Animation beats:** checkpoint dots `scale + color` 0.4s staggered; text stream; chips `y/opacity` pop; `[AI]` token amber `yoyo`; Checks numbers GSAP count-up. **Reduced motion:** final drafted paragraph with chips + completed checks, no streaming.
6. **States:** generating (checkpoints running), drafted (paragraph + chips), attention (`[AI]` unresolved), checks-summary, trust footer *"AI prepares work for review — it does not replace judgment."*
7. **Reuse vs new:** *Reuse* — checkpoint/stepper pattern, `Cite` chip + `FactHoverCard` popover styling, Checks panel layout, `[AI]` token convention. *New* — the static "document" surface (no live TipTap), the orchestrated checkpoint timeline.
8. **Responsive:** desktop 3-pane; mobile = document first, checkpoints collapse to a top progress bar, Checks panel becomes a bottom summary card.

### Demo 4 — Matter War-Room  ·  light fidelity

1. **Single idea:** one matter, everything in one place — status/stage, the blocking issue, next hearing, tasks, document count, and a system-suggested next action — all retrievable at a glance, each drilling to its source. Promise: *"Find any document, fact, draft, or deadline in seconds."*
2. **Layout** (from `MatterDetailView` + `DetailRightSidebar`): a compact matter header (title, **Status** + **Stage** pills), a 2-up of a **blocking-severity card** (amber) and a **next-hearing card**, a short task list with the product checkbox, a documents/facts count strip, and a right-rail **"Next action"** suggestion + **"From your past cases"** recall teaser.
3. **Mock fixtures:** *Arjun Enterprises* · Status **Active** · Stage **Drafting**. Blocking (amber): *"Statutory notice proof not linked."* Next hearing: *"District Court Bhopal — 18 Jun 2026."* Tasks: *Verify cheque return memo · Draft bail reply · Link FIR annexures*. Counts: *14 documents · 23 facts · 2 drafts*. Next action: *"Link Legal_Notice.pdf to complete s.138 chain."* Recall: *"Reuse argument from Rahul Sharma vs State."*
4. **Interaction script:** *Idle* — cards reveal in a stagger; the attention pulse on the blocking card breathes; counts tick up; the "Next action" chip nudges. *User-driven:* hover cards lift; clicking the blocking card or a count opens a small source popover ("→ opens Cheque_Return_Memo.pdf p.1"). Mostly ambient — it's a "glance" demo. Reset re-staggers.
5. **Animation beats:** card stagger `y/opacity` 0.08s; count-up; amber pulse `box-shadow yoyo`. **Reduced motion:** static final layout.
6. **States:** default, hover (lift), drill (source popover), idle pulse.
7. **Reuse vs new:** *Reuse* — `StatusBadge`/`StageBadge` styles, blocking-severity color system, product checkbox, card tokens, counts strip. *New* — the condensed marketing arrangement (the real screen is far larger), the drill-to-source popover.
8. **Responsive:** desktop 2-col (main + right rail); mobile single column, right-rail items become inline cards under the fold.

---

## 5. What I'm explicitly NOT doing in this first build (and why)
- **Recall / "From your past cases" as its own demo** — folded into War-Room rail to avoid redundancy; can be promoted later.
- **Fact-graph (xyflow) demo** — highest build/perf cost; reserve as a phase-3 "wow" once the four above land.
- **Enterprise / Circulars demo** — B2B audience, lower marketing leverage; revisit after the advocate-facing four.
- **Real react-pdf / TipTap / xyflow runtime** — too heavy and stateful for an offline on-rails demo; I replicate their *look* with lightweight mocked surfaces.

---

## 6. Next step
Approve §3–§4 (or edit the demo set), and answer **Decision A** (build tech) and **Decision B** (visual language) in §2. On approval I'll build **Demo 1 (Source-Linked Ask)** first as the flagship, get your sign-off on it, then proceed to demos 2–4.
