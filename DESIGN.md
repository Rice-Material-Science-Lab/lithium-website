# Design Direction: Battery Dendrites

Educational resource on lithium metal battery dendrites and an interactive Lattice Kinetic Monte Carlo (LKMC) simulator, built by students in collaboration with Prof. Ming Tang's Mesoscale Materials Science Group at Rice University.

## Dial

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

- **ENERGY 2 (Balanced):** Editorial Rice University authority with approachable science diagrams and a crisp, focused simulator workbench.
- **RHYTHM 2 (Consistent with breaks):** Structured numbered reading flow on the homepage broken up by full-bleed dark/brand panels, interactive widgets, and distinct page templates on `/sim`, `/library`, `/references`, `/research`, and `/about`.
- **MOTION 1 (Calm):** Purposeful state transitions and hover feedback only. Continuous background motion (hero video) ships with a pause control and honors `prefers-reduced-motion`.

## Identity & Palette

- **Core colors:** Rice Blue (`#00205b`) and Rice Gray (`#7c7e7f`), paired with neutral light (`#f4f5f5` / `#ffffff`) and deep Rice Blue dark (`#091226` / `#001a4a`) surfaces.
- **Accent:** Rice Blue (`--brand: #00205b`) in light mode; Rice Bright Blue (`--brand: #9fddf9`) in dark mode.
- **Semantic & scientific tokens:** `--success`, `--warning`, `--caution`, and `--destructive` tuned for WCAG AA text contrast on both themes; `--lattice-*` tokens distinguish physical atom states in the LKMC simulator and match accompanying videos.

## Typography

- **Headings:** `Cormorant Garamond` — editorial academic serif matching Rice University's scholarly identity.
- **Body & UI:** `Lato` — clean, high-legibility humanist sans for science explanation and dense simulator controls.
- **Numeric / DOIs:** `Geist Mono` with `tabular-nums` — reserved strictly for DOIs, step counters, and lattice coordinates where fixed-width alignment aids scanning.
- **Eyebrow labels:** Uppercase section markers (`tracking-[0.12em]`) used sparingly at chapter boundaries to pair chapter numbers with titles.

## Radii, Elevation & Surface Decisions

- **Radii:** Rounded containers (`rounded-xl` / `rounded-2xl`) for content cards and dialogs; moderate `rounded-lg` / `rounded-xl` for inputs and utility buttons; `rounded-full` reserved for compact status badges, icon buttons, and segmented pills where shape distinguishes selection.
- **Elevation:** Flat bordered cards at rest; subtle shadows reserved for floating overlays (dialogs, popovers, sticky search bar, navbar) and active hover elevation.
- **Glassmorphism (R-10):** Limited to at most 1–2 floating controls over video/media or sticky chrome, never applied to opaque cards.
- **Glows / Gradients (R-01, R-13):** Subtle Rice Blue scrim over hero video for text contrast only; no decorative blur orbs or neon glows.
- **Icons (R-04):** `lucide-react` chosen for compact UI affordances matching Lato's stroke weight; custom domain SVGs for battery schematics and daily-life icons. Avoid generic AI ornament icons (`Sparkles`).
- **Arrows (R-08):** Directional arrows reserved for links that jump to another page or section, not every button.
- **Hex motif (R-07):** Hexagonal lattice represents the literal triangular/hex LKMC simulation grid on `/sim`.
