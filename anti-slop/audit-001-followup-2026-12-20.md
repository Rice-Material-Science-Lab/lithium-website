# Anti-Slop Audit 001 Follow-Up (2026-12-20)

Applied all approved findings (1–39) from `audit-001-2026-12-20.md` on branch `antislop/full-audit-fixes`.

## Key Changes

- **Design direction (R-37, R-31):** Added `DESIGN.md` declaring `ENERGY 2 / RHYTHM 2 / MOTION 1`, Rice University brand palette, typography roles, radius/elevation rules, and one-line justifications for every Purpose-Gate decision.
- **Honest content & copywriting (R-02, R-15, R-16, R-17, R-18, R-23, R-24, R-36, R-38):**
  - Replaced Nelson Tang's placeholder `"..."` / `"....."` and dead `"johndoe@gmail.com"` link in `lib/team.ts` with honest pending copy.
  - Removed all 50+ authored em dashes (`—` / `&mdash;`) and `--` prose dashes across `lib/metadata.ts`, homepage sections, `/sim` Help Dialog and tooltips, `/library`, and `/references` (preserving the single verbatim published paper title at `app/references/page.tsx:603`).
  - Synced `help-dialog.tsx` with real `/sim` behavior (removed nonexistent `v_dp`/`E_dp`, multi-species swatch picker, Batch Run `×` collapse, and pan/zoom claims; added `90°` graphite lattice note; qualified the preliminary sweep observation; fixed grammar and `params-card.tsx` typo).
  - Updated `detection-methods.tsx` from `"Nine techniques, 28 peer-reviewed papers"` to `"13 detection techniques, 44 peer-reviewed papers"`, cited Energy Safe Victoria / Fisher Engineering in `stats-strip.tsx`, and cited general battery literature / References in `chemistry-comparison.tsx`.
  - Populated real ACS-verified author lists for the 3 empty-author DOIs in `app/references/page.tsx`.
  - Replaced `Sparkles` icons, removed `"curated"` and promotional clichés, fixed US spelling consistency, stripped Wikimedia `utm_*` params, changed `FeatureCard` default CTA from `"Learn more"`, and converted feature card headings to sentence case.
- **Contrast & themes (R-25, R-34):**
  - Darkened light `--warning`, `--success`, `--caution`, `--input`, `--diagram-electron`, and `--lattice-deposited`, plus dark `--input`, verifying all text pairings >= `4.5:1` and non-text UI pairings >= `3.0:1` via `contrast-check.py`.
  - Fixed invisible 1:1 light-mode user-bubble markdown links in `chat-panel-body.tsx` / `memoized-markdown.tsx`.
  - Fixed dark-mode `--primary`-on-`--card` low contrast on `/sim` buttons/headers/separators using `bg-brand-strong` / `bg-muted`.
  - Fixed dark-mode `SHORT CIRCUIT` label (`fill-destructive-foreground`), inactive tab text contrast, opacity-muted labels/counts/DOIs, and the light-mode empty-lattice dot border in `help-dialog.tsx`.
- **Keyboard, focus, semantics & states (R-03, R-26, R-27, R-32, R-39, R-40):**
  - Fixed desktop `/sim` navbar overlap (`lg:pt-24` + `lg:pr-20` clearing both the navbar and collapse chevron) and clipped `atom-counts`/`batch-run` tabs.
  - Restored visible `2px solid var(--brand)` focus outlines across `button`, `input`, `select`, `switch`, `slider`, `tabs`, `chart`, `snapshot-gallery`, `references`, and `battery-checkup`.
  - Mounted `ThemeHotkey` in `ThemeProvider` so the documented `D` shortcut works; fixed `Dense growth` preset exceeding `depAttFreq` slider max; prevented global Spacebar from hijacking focused controls; added real `disabled` attrs on timeline controls; removed `.blur()` calls; added roving tabindex + arrow keys on custom radiogroups; added focus open/trap/return management on `ChatPanelBody`.
  - Added WASM load error/retry banner and Batch Run validation/empty/error states in `sim.tsx`, iframe loading fallback in `library.tsx`, helpful empty state in `NewsPanel`, and `role="status"` on loading states.
  - Expanded base-layer cursor rules in `globals.css`, wired `<label>`/`htmlFor`/`aria-label`/`aria-hidden` across controls and icons, fixed duplicate `<h1>` in Library viewer, skipped `<h3>` in Help Dialog, block nesting in `<button>`/`<legend>`/`<dl>`, and added `<caption>`/`scope="col"` on data tables.
  - Added pause control to `battery-basics.tsx`, wired Pause state into `dendrite-formation.tsx` ions/pulses and `hero.tsx` scroll dot, added `prefers-reduced-motion` guards to `border-beam.tsx`, `highlighter.tsx`, `quiz-section.tsx`, `dendrite-formation.tsx`, and hover transitions.
  - Set `width`/`height` and `preload={inactive ? "none" : "auto"}` on hero `<video>` elements and `width`/`height` on Library `<img>`.
  - Removed 6 unused/dead component files (`Beams.jsx`, `horizontal-scroll-section.tsx`, `blur-fade.tsx`, `dock.tsx`, `hexagon-pattern.tsx`, `navigation-menu.tsx`), unused `ThemeToggle`, and trimmed unused `AnimatedThemeToggler` variants.
  - Deduplicated `highlight.js` stylesheet injection in `memoized-markdown.tsx` and made `<pre>` horizontally scrollable.
  - Raised mobile touch targets to >=44px across nav, dialogs, forms, `/sim`, homepage, `/about`, `/library`, `/references`, and `/research`.
- **Visual restraint & code comments (R-01, R-06, R-07, R-09, R-10, R-11, R-12, R-13, antislop-code):**
  - Removed opaque-card `backdrop-blur-xl`, decorative `blur-3xl` glow orbs, top radial washes, dual infinite `<BorderBeam>`s, neon slider glow, decorative hex background pattern on `/about`, decorative left stripe on `/library`, and heavy diffuse shadows.
  - Shifted universal pill controls toward consistent `rounded-xl` / `rounded-lg` geometry.
  - Removed decorative dash/box-drawing comment banners, changelog/PR-history notes, stale/contradictory comments, excuse comments, and signature-echo JSDoc blocks.

## Verification

- `npm run lint`: PASS (exit 0)
- `npm run typecheck`: PASS (exit 0)
- `npm run build`: PASS (exit 0, 14/14 routes)
- `contrast-check.py`: PASS on all updated text (>=4.5:1) and non-text UI (>=3.0:1) tokens
- Em-dash scan: 0 authored em dashes remain (`app/references/page.tsx:603` retains the verbatim published paper title)
- `Sparkles` scan: 0 matches
- Visual browser verification (`1440x900`): Before/after screenshots saved under `anti-slop/screenshots/`

## Remaining Follow-Ups Outside Scope

- Real team member portraits (`public/team/*.jpg`) and Nelson Tang's final bio/email still need to be supplied by the team.
- Full keyboard-only traversal of individual cells inside `react-hexgrid`'s SVG lattice remains a deeper interactive refactor for a follow-up PR if needed.
- EV charging schedule (`app/api/ev-schedule/`, `lib/ev-schedule.ts`, `components/pages/homepage/section-cards/ev-charging-schedule.tsx`) was already uncommitted on `main` prior to this audit and is included with its antislop fixes.
