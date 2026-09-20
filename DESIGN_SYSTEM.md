# chrt Design System

The visual and interaction language behind **chrt** — a monochrome, hairline-ruled "spec sheet"
aesthetic. This document is written so the same look can be built **on any platform** (web, native
mobile, desktop, print-like marketing surfaces) without re-deciding how anything should look.

Everything here is derived from real, used source in this repository — not theory and not theme
keys that are declared but never applied. Values are exact; where a recipe is an interpretation of
an inline pattern, it is marked **Inferred**.

---

## How to use this document

**Who it is for.** Designers and engineers (and AI agents) starting a *new* project — a landing
page, a mobile app, a desktop utility — that should feel like chrt, or extending this one.

**The one rule that makes portability work.** Token names are **semantic and brand-neutral**:
`page`, `panel`, `ink`, `dim`, `hair`, `hair-strong`, `signal`, `steel`, `gain`, `loss`, `be`.
They describe *roles*, not products. Reuse the names unchanged on every platform; only their
values are themeable. `signal` is "the one accent", not "the red button".

**Canonical vs. illustrative.**

- §2 (Foundations) is **canonical**. Treat the hex values, px sizes, weights and timings as
  contracts.
- §3–§4 describe **this app's** components and patterns. Copy the visual spec, not the domain
  logic. Where the code and this doc disagree, the code wins and the doc is a bug.
- §5 maps the foundations onto other platforms.
- §6 is the machine-readable source of truth for tokens.

**The two UI layers.** The identity-defining layer is a hand-written **Spec Sheet** of CSS
component classes (`.btn`, `.field`, `.spec-label`, `.stamp`, `.chip`, `.data`, `.display-*`,
`.wordmark`, `.reg-marks`, `.grain`) over semantic color tokens. The second layer is a set of
shadcn **base-nova** primitives (`components/ui/*`) imported sparingly and restyled with the same
tokens. When the two disagree, the Spec Sheet layer wins.

> Note: `.panel` and `.hairline` are defined in `app/globals.css` but **not used** anywhere in app
> code. Surfaces are built with the utilities `border border-hair bg-panel`. Do not rely on the
> component classes when porting; use the utility recipe in §3.6.

### Provenance (source of truth in this repo)

| Concern | File |
| --- | --- |
| All tokens, base layer, component classes, utilities | `app/globals.css` |
| Font wiring, `<html>` theme class, boot script, grain layer | `app/layout.tsx` |
| Theme resolution / persistence (dark ⇄ paper) | `lib/theme.ts` |
| shadcn config (style, aliases, icon library) | `components.json` |
| Framework + Tailwind deps | `package.json` |
| App shell (header, dock, toasts, PWA) | `app/(app)/layout.tsx` |
| shadcn base-nova primitives | `components/ui/*.tsx` |
| Brand wordmark (lockup) | `components/Wordmark.tsx` |
| Brand mark / maskable icon | `public/brand/chrt-mark.svg`, `public/brand/chrt-maskable.svg` |
| Icon generator + vendored face | `scripts/brand-icons.mjs`, `scripts/assets/InstrumentSerif-Regular.ttf` (OFL) |
| PWA manifest + theme colors | `app/manifest.ts` |

---

## 1. Brand

### 1.1 Name and casing

- The product name is **chrt** (lowercase; "chart" without the *a*).
- The **wordmark / logo register is always lowercase**: headings using `.wordmark`, app icons,
  PWA short name, and `<title>`.
- In **running text**: `Chrt` at the start of a sentence, `chrt` otherwise.
- Headers wrapped in the bracket motif render lowercase, e.g. `[trades]`, `[analytics]`. (The `chrt`
  wordmark is the logo lockup — `components/Wordmark.tsx` — not a bracket heading.)

### 1.2 Logo, mark and lockup

The mark is the word **`chrt` in Instrument Serif**, set lowercase at weight 400, flanked by two
hairline square brackets that rise above cap height — an editorial, printed-schematic lockup. The
brackets are drawn strokes (not glyphs), so they stay square and hairline at any size. Render it with
`components/Wordmark.tsx`.

| Property | Value |
| --- | --- |
| Lockup | bracket + `chrt` + bracket (`components/Wordmark.tsx`) |
| Bracket color | `--dim` in UI chrome; `#8a8a8a` on the light icon |
| Word color | `--ink` (UI); `#2e2e2e` on the light icon |
| Icon ground | `#e8e8e8` (paper), full-bleed square |
| Type | Instrument Serif 400, `letter-spacing: 0`, `line-height: 1.05` |
| Bracket height | `0.95em` (icons: 122 on a 512 canvas, ≈23.8%) |
| Bracket width | `0.3em` (icons: 38 on a 512 canvas, ≈7.4%) |
| Bracket stroke | `0.03em`, floored at 1px (icons: 4 on a 512 canvas) |
| Inner gap | `0.03em` per side (icons: 4 on a 512 canvas) |
| Maskable variant | Same art scaled to 0.8 with a safe area for platform masking |

**Clear space.** Keep at least the height of one bracket stroke clear on all four sides. On icons,
the ground is the full square.

**Do / don't**

- Do render the brackets in `--dim` when the mark sits on a page surface, so the word dominates.
- Do keep the wordmark lowercase everywhere.
- Don't add color, gradient, outline, or a drop shadow to the mark.
- Don't re-space the brackets, change the bracket height, or change the typeface.
- Don't place the mark on a mid-tone; use `--page` or `--panel`.

```svg
<!-- Lockup essence (see public/brand/chrt-mark.svg for the 512px, glyph-outlined build) -->
<g fill="none" stroke="#8a8a8a" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter">
  <path d="M165.7 195 H127.7 V317 H165.7"/>
  <path d="M346.3 195 H384.3 V317 H346.3"/>
</g>
<path d="<!-- chrt, Instrument Serif 400, outlined to paths -->" fill="#2e2e2e"/>
```

> The UI wordmark (`.wordmark`, `--font-brand`) is **Instrument Serif 400**; every other slot stays
> Inter. The app icon (`app/icon.svg`, `public/brand/*`, generated by `scripts/brand-icons.mjs`)
> outlines the Instrument Serif glyphs to paths at build time, so it carries no font dependency.
> Regenerate with `node scripts/brand-icons.mjs`; it reads the vendored
> `scripts/assets/InstrumentSerif-Regular.ttf` (OFL) via the `opentype.js` devDependency.

### 1.3 Personality and principles

The system is an **instrument panel, not an appliance**. It reads like a printed spec sheet: ruled,
tracks tightly, exact, unornamented. These principles decide every ambiguous case.

1. **Monochrome discipline.** The interface is greyscale. Exactly one accent color exists
   (`--signal`). Color is information, never decoration.
2. **One signal.** Red is reserved for loss, destructive actions, and the live indicator. Never use
   it for emphasis, branding, or "attention".
3. **Hairlines, not shadows.** Structure comes from 1px rules and surface steps, not elevation.
4. **Zero radius.** Rectangles are square. The only round shapes are true circles (avatars, pulse,
   spinner, FAB, progress). Hard edges are the signature.
5. **Data is the hero.** Numbers get the largest type, tabular figures, and high contrast. Labels
   stay small, uppercase, tracked and dim.
6. **Labels are instruments.** Every label/caption/button is uppercase, positively tracked, and
   small. One family (Inter) carries display, body and data; the only exception is the `chrt`
   wordmark, which is Instrument Serif (the `--font-brand` slot).
7. **Motion is functional.** Movement explains state change (drawers, header collapse, page
   transitions). It is short, eased, and always removable.
8. **Density with air.** Tight control internals, generous section spacing. 4px grid.

### 1.4 Voice and tone

- Terse, factual, no exclamation. Labels are nouns (`Performance`, `Open Positions`, `Recent
  Trades`). Buttons are verbs (`Close at Market`, `Sign In`, `Confirm Delete`).
- Errors are plain and uppercase-tracked, not conversational: `Invalid email or password`.
- Numbers always carry a sign and currency: `+$1,240.50`, `-$320.00`, `—` when absent.
- Empty states state the fact, then the next action: "No trades on record" / "Log your first trade
  above."

---

## 2. Foundations

### 2.1 Color

A small greyscale ramp plus a single red signal. Dark is canonical; `[data-theme="paper"]` is the
lightness flip of the same roles.

| Token | Role | Dark (`:root`) | Paper | Utilities | Used for |
| --- | --- | --- | --- | --- | --- |
| `--page` | Base ground | `#1e1e1e` | `#e8e8e8` | `bg-page`, `text-page` | App/page background; inverse text on ink fills |
| `--panel` | Raised surface | `#262626` | `#e0e0e0` | `bg-panel` | Cards, panels, drawers, toolbars |
| `--panel-2` | Second surface | `#2e2e2e` | `#d8d8d8` | `bg-panel-2` | Swipe-action rail, secondary surface |
| `--ink` | Foreground / fill | `#e8e8e8` | `#2e2e2e` | `bg-ink`, `text-ink` | Primary text; solid control fill |
| `--dim` | Muted | `rgba(232,232,232,.55)` | `rgba(46,46,46,.55)` | `text-dim` | Secondary text, all micro-labels |
| `--hair` | Hairline | `rgba(232,232,232,.16)` | `rgba(46,46,46,.16)` | `border-hair`, `divide-hair` | Default 1px borders/dividers |
| `--hair-strong` | Emphasis line | `rgba(232,232,232,.3)` | `rgba(46,46,46,.32)` | `border-hair-strong` | Hover, tooltips, registration marks |
| `--signal` | Accent / danger | `#b5544e` | `#b04a44` | `bg-signal`, `text-signal` | Loss, destructive, live pulse, selection |
| `--steel` | Neutral mid | `#8a8a85` | `#6e6e69` | `bg-steel`, `text-steel` | Break-even bars, chart neutral |
| `--gain` | Positive P&L | `var(--ink)` | `var(--ink)` | `text-gain` | Wins (greyscale, **not green**) |
| `--loss` | Negative P&L | `var(--signal)` | `var(--signal)` | `text-loss` | Losses |
| `--be` | Break-even | `var(--steel)` | `var(--steel)` | `text-be` | Break-even outcome |
| `--grain-opacity` | Film grain | `0.035` | `0.05` | — | `.grain` overlay strength |

**Semantic rules.**

- **P&L mapping is fixed:** `gain = ink`, `loss = signal`, `be = steel`. Do not introduce green/red.
- **State color comes from alpha tints of `--ink`,** never new colors:
  `bg-ink/5` (row hover), `bg-ink/6` (button hover), `bg-ink/10` and `bg-ink/12` (secondary/accent).
  Build them with `color-mix(in srgb, var(--ink) N%, transparent)`.
- **Solid fills invert:** `bg-ink` uses `text-page`; `bg-signal` (solid danger) uses `#fff`.
- **Destructive tint:** `bg-signal/10` with `text-loss`; hover `bg-signal/12`–`/20`.

**Hard-coded colors used directly.**

| Value | Where | Purpose |
| --- | --- | --- |
| `#fff` | `::selection`, `.btn-solid-danger` | Text on solid red |
| `#fff` | `::selection` foreground | Selected text |
| `bg-black/10` | Dialog / Drawer overlay | Scrim |
| `rgba(0,0,0,0.45)` | BottomNav FAB, ChartTooltip | The only two shadows |

**Selection.** `::selection { background: var(--signal); color: #fff }` — the one place signal is
used as a highlight.

**Modes and boot.** `:root` sets `color-scheme: dark` and the dark palette. `[data-theme="paper"]`
sets `color-scheme: light` and flips the greyscale. `lib/theme.ts` persists the *mode*
(`dark` | `light` | `system`) in `localStorage["chrt-theme"]` and a `chrt-theme` cookie so SSR
matches first paint. A blocking boot script (`app/layout.tsx`) resolves and applies the theme before
paint, toggles `.dark`, and swaps `<meta name="theme-color">`: dark `#1e1e1e`, paper `#e8e8e8`.

#### shadcn token bridge

Defined in `:root` and exposed through `@theme inline` so base-nova primitives inherit the palette.

| Token | Value | Maps to |
| --- | --- | --- |
| `--background` / `--foreground` | `var(--page)` / `var(--ink)` | page / primary text |
| `--card`, `--popover` / `-foreground` | `var(--panel)` / `var(--ink)` | surfaces |
| `--primary` / `--primary-foreground` | `var(--ink)` / `var(--page)` | solid default button |
| `--secondary` | `color-mix(in srgb, var(--ink) 10%, transparent)` | subtle fill |
| `--muted` / `--muted-foreground` | `color-mix(in srgb, var(--ink) 8%, transparent)` / `var(--dim)` | muted surface / text |
| `--accent` / `--accent-foreground` | `color-mix(in srgb, var(--ink) 12%, transparent)` / `var(--ink)` | hover/active |
| `--destructive` | `var(--signal)` | danger |
| `--border`, `--input` | `var(--hair)` | borders |
| `--ring` | `var(--ink)` | focus ring |
| `--radius` | `0rem` | global radius |
| `--sidebar*` | panel / ink / hair variants | sidebar (declared; unused here) |

### 2.2 Typography

One family, four semantic slots, plus a brand slot. Everything — display, headings, body, labels,
data and instrument symbols — is **Inter**; the `chrt` wordmark is **Instrument Serif**
(`--font-brand`). The slots exist so the register can change later without touching call sites;
today the four Inter slots all resolve to the same stack.

| Token | Stack | Loading |
| --- | --- | --- |
| `--font-display` | `var(--font-inter), ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` | `Inter` via `next/font/google` (variable), `subsets:["latin"]`, `display:"swap"`, exposed as `--font-inter` on `<html>` |
| `--font-sans` | same as `--font-display` | same load as `--font-display` |
| `--font-heading` | same as `--font-display` | same load as `--font-display` |
| `--font-data` | same as `--font-display` | same load as `--font-display` |
| `--font-brand` | `var(--font-instrument), "Instrument Serif", ui-serif, Georgia, "Times New Roman", serif` | `Instrument_Serif` via `next/font/google`, `weight:["400"]`, `subsets:["latin"]`, `display:"swap"`, exposed as `--font-instrument` on `<html>`. The wordmark only. |

Fallback policy: the self-hosted webfont is first; the system stack (starting ui-sans-serif) is the
fallback, so Windows no longer drops to Arial the way the old `Helvetica Neue` stack did. The brand
slot falls back to `ui-serif`/Georgia. `--font-data` is the labels/data/numbers slot and **is not
monospaced** — alignment comes from `.data { font-variant-numeric: tabular-nums }`, which Inter
supports. `.display-md` and chrome titles reuse Inter at 700; the wordmark is Instrument Serif 400
(`--font-brand`).

#### Type scale

| Role | Token / class | Family | Size | Weight | Line-height | Tracking | Casing |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Display XL | `.display-xl` | display | inherit | 700 | `0.9` | `-0.03em` | uppercase |
| Display LG | `.display-lg` | display | inherit | 700 | `0.94` | `-0.028em` | uppercase |
| Display MD | `.display-md` | heading | inherit | 700 | `1` | `-0.02em` | uppercase |
| Wordmark | `.wordmark` | brand | inherit | 400 | `1.05` | `0` | **lowercase** |
| Hero / page title | inline (`.wordmark` / `.display-xl`) | brand / display | `clamp(17px, calc(10vw - 14px), 30px)` → 44px at `sm`; 15px compact | 400 / 700 | `1.05–0.94` | `0 / -0.03em` | lowercase on `h1` |
| Big number | `.data text-4xl font-semibold` | data | `2.25rem` / 36px (`text-4xl`) | 600 | — | `tracking-tight` | — |
| Stat value | `.data text-xl font-semibold` | data | `1.25rem` / 20px | 600 | — | tabular | — |
| Symbol / quote | `.data text-lg font-semibold` | data | `1.125rem` / 18px (`text-lg`) | 600 | — | `tracking-tight` | — |
| Body default | `text-sm` | sans | `0.875rem` / 14px | 400 | leading | — | — |
| Small body | `text-xs` | sans | `0.75rem` / 12px | 400 | `leading-relaxed` | — | — |
| Section label | `.spec-label` | data | `0.625rem` / 10px | 400 | `1` | `0.16em` | uppercase, `--dim` |
| Section label strong | `.spec-label-strong` | data | `0.625rem` / 10px | 400 | `1` | `0.16em` | uppercase, `--ink` |
| Data / numeric | `.data` | data | inherit | inherit | — | tabular | `tnum` |
| Caption / nav label | utility | data | `10px` / `11px` | 400 | — | `0.12em–0.16em` | uppercase |
| Button label | `.btn` | data | `0.6875rem` / 11px | 400 (500 primary/solid) | — | `0.14em` | uppercase |
| Chip | `.chip` | data | `0.625rem` / 10px | 400 (500 active) | — | `0.12em` | uppercase |
| Stamp | `.stamp` | data | `0.5625rem` / 9px | 400 | `1` | `0.14em` | uppercase |
| Field text | `.field` | data | `1rem` / 16px (never below 16px on mobile inputs) | 400 | — | tabular | — |

Dominant weights: **400** body/labels, **500** control labels and active chips, **600** data
values, numbers and symbols, **700** display and chrome titles. The wordmark is **400** Instrument
Serif. No 300/800/900 weights are
in use.

**Numerals.** Any figure in a table, KPI, or side-by-side context uses `.data`:
`font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1`. Never use descending
(non-tabular) figures for money or metrics.

### 2.3 Spacing and sizing

4px base unit. Observed values, most → least frequent.

| Token | px | Typical use |
| --- | --- | --- |
| `space-1` / `space-1.5` | 4 / 6 | icon+label, chip rows |
| `space-2` / `space-2.5` | 8 / 10 | button rows, tight stacks |
| `space-3` | 12 | form grids, KPI grids |
| `space-4` / `space-5` | 16 / 20 | form fields, drawer sections |
| `space-8` | 32 | home two-column grid gap |
| `space-12` | 48 | between major sections |

**Padding.** Panels `p-5 sm:p-6` (primary form/panel), KPI cells `px-3.5 py-3.5` (14px), table cells
`py-3.5`, empty-state `p-12`. Page gutter `px-4` (16px); panel interiors `sm:px-6`. Drawer/dialog
header+body `px-5` (20px).

**Control and device heights.**

| Element | Height |
| --- | --- |
| `.btn` / `.field` | `2.75rem` / 44px |
| Primary submit | `min-h-12` / 48px |
| Segmented control | `min-h-11` / 44px |
| Secondary action | `min-h-10` / 40px |
| Header icon button | `h-9 w-9` / 36px |
| Chip | `2rem` / 32px |
| Bottom dock row | `3.75rem` / 60px |
| FAB | `2.75rem` / 44px circle |
| Avatar | `2.75rem` / 44px circle |
| Calendar cell | `3.5rem` / 56px |

**Touch targets.** Never below ~40px; the canonical minimum is 44px. Text-only targets get
padding to reach it.

**Layout widths.** Content column `max-w-5xl` (1024px), `xl:max-w-6xl` (1152px),
`2xl:max-w-7xl` (1280px). Auth column `max-w-md` (28rem). Drawer x-axis `75%` mobile / `24rem`
desktop.

### 2.4 Shape (radius)

| Token | Value |
| --- | --- |
| `--radius-sm/md/lg/xl/2xl/3xl/4xl` | all `0rem` |
| `--radius` (shadcn) | `0rem` |
| `rounded-full` | `full` — **circles only** |

**Everything rectangular is square.** Even primitives that carry `rounded-lg`/`rounded-xl`
resolve to `0`. The only round shapes are: BottomNav FAB, `Progress` track/indicator, `Spinner`,
the live pulse dot, `DrawerSwipeHandle` grabber, carousel dots, and avatars. When porting, never
round a rectangle's corners.

### 2.5 Borders and elevation

| Pattern | Value | Where |
| --- | --- | --- |
| Default UI border | `1px solid var(--hair)` | panels, buttons, fields, stamps, tables |
| Emphasis border | `1px solid var(--hair-strong)` | hover, tooltips, reg-marks, warning blocks |
| Inverted border | `1px solid currentColor` | `.stamp` |
| Dividers | `border-b` / `border-t` / `divide-y` + `border-hair` | tables, lists, panel headers/footers |
| Registration marks | `1px` on a 7px corner (`--hair-strong`) | `.reg-marks` (top-left + top-right only) |
| Focus (custom) | `.field:focus { border-color: var(--ink) }` | fields |
| Focus (base-nova) | `focus-visible:border-ring ring-3 ring-ring/50` | primitives |

**Elevation is surface color + a 1px line, not shadow.** The complete inventory of shadows is:

| Shadow | Value | Where |
| --- | --- | --- |
| FAB | `0 6px 20px rgba(0,0,0,0.45)` | `components/BottomNav.tsx` |
| Chart tooltip | `0 10px 30px rgba(0,0,0,0.45)` | `components/analytics/ChartTooltip.tsx` |
| Tabs active | `shadow-sm` (near-flat) | `components/ui/tabs.tsx` |

A ported app must not add drop shadows to cards, buttons, or bars.

### 2.6 Iconography

| Property | Value |
| --- | --- |
| Library | `lucide-react` |
| Default stroke width | `1.5` |
| FAB "+" stroke width | `2.25` |
| Expand/collapse affordances | `1.75` (e.g. StatsReel) |
| Sizes | `h-4 w-4` (16px) in controls/header; `h-5 w-5` (20px) in nav/dock; `h-3 w-3` / `h-3.5 w-3.5` inline |
| Color | inherits `currentColor` (so it follows `text-ink` / `text-dim`) |
| Icon button | `h-9 w-9` bordered square, `text-dim` → hover `text-ink` + `border-hair-strong` |

Icons are line-drawn, monochrome, and never filled. An icon alone must carry an accessible label
(`aria-label`).

### 2.7 Motion

| Context | Duration | Easing |
| --- | --- | --- |
| Controls (`.btn`, `.field`, `.chip`, links, nav) | `150ms` | `ease` |
| Row swipe settle | `200ms` | `ease-out` |
| Drawer content fade | `300ms` | `cubic-bezier(0.45, 1.005, 0, 1.005)` |
| Header collapse / expand | `400ms` | `cubic-bezier(0.32, 0.72, 0, 1)` |
| Drawer popup show/hide | `450ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Drawer overlay | `450ms` | `cubic-bezier(0.32, 0.72, 0, 1)` |
| Dialog open/close | `100ms` | `fade-in-0/out-0` + `zoom-in-95/out-95` |
| Page exit (View Transition) | `300ms` | `ease` |
| Page enter (View Transition) | `420ms` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| Anchor: header, dock | `0ms` | `animation: none` (shared elements hold still) |
| Stats reel autoplay | delay `2000ms`, slide `750ms`, FLIP `650ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Press feedback | immediate | `.btn:active { transform: scale(0.985) }`; toggles/FAB `active:scale-[0.97]` / `active:scale-95` |

**Reduced motion.** A global guard forces `animation:none !important; transition:none !important`
on all elements under `@media (prefers-reduced-motion: reduce)`. `StatsReel` also disables autoplay
in JS, and View Transition durations are zeroed. Every port must keep this guard.

**Page transitions.** `components/PageTransition.tsx` wraps each page body in React's
`<ViewTransition enter="page-enter" exit="page-exit" default="none">`. The sticky header and bottom
dock are anchored as shared elements (`view-transition-name: site-header` / `bottom-dock`) so they
hold perfectly still while the page body crossfades. Browsers without View Transitions swap
instantly.

### 2.8 Interaction states

| State | Rule |
| --- | --- |
| Hover | Only under `@media (hover: hover)`. Buttons: border → `--hair-strong`, fill `ink/6%`. Rows: `bg-ink/5`. |
| Active / press | Scale down (`0.985` buttons, `0.97`–`0.95` toggles), or a tint (`bg-ink/10`). |
| Focus | Border/ring in `--ink`, never removed. Fields change border color; primitives get `ring-3 ring-ring/50`. |
| Selected | Inverted fill: `bg-ink` + `text-page` (chips, segmented, active tab). |
| Disabled | `opacity-40` (custom) or `opacity-50` (base-nova); `pointer-events-none`. |
| Busy | Swap label for a `Spinner` + pending text, set `aria-busy`, keep the same height. |
| Empty | A bordered panel (`p-12 text-center`) or a centered `text-sm text-dim` line. |
| Error | Border + text in `--loss`, uppercase tracked; never a filled red banner. |

### 2.9 Accessibility

- **Contrast:** `--ink` on `--page`/`--panel` is high contrast in both modes. `--dim` is for
  secondary text and labels only — never body copy or the sole carrier of meaning.
- **Never color alone:** direction (`long`/`short`) and outcome also carry a word/stamp, not just
  gain/loss color.
- **Focus is mandatory.** Do not remove outlines without a border/ring replacement in `--ink`.
- **Reduced motion** is respected globally (§2.7).
- **Tap targets** ≥40px, canonical 44px (§2.3).
- **Labels:** every input has a visible `.spec-label`; icon-only buttons carry `aria-label`.
- **Safe areas:** respect top/bottom insets when installed (see §4.7).
- **Zoom:** the viewport pins `maximumScale: 1`; inputs must stay at 16px to avoid iOS auto-zoom.

---

## 3. Components

Paths are relative to the repo root. Quoted class strings are the actual source unless marked
**Inferred**.

### 3.1 Buttons

There are **two** buttons. Application code overwhelmingly uses the custom Spec Sheet button.

#### Custom (dominant) — `app/globals.css`

Base `.btn`:

```
inline-flex items-center justify-center gap-2
min-height: 2.75rem; padding: 0 1rem
border: 1px solid var(--hair); background: transparent; color: var(--ink)
font-data 0.6875rem (11px); letter-spacing: 0.14em; text-transform: uppercase
transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease, transform 150ms ease
```

| Variant | Class | Additional |
| --- | --- | --- |
| Default / outline | `.btn` | hover: `border-color --hair-strong`, `background ink/6%`; active `scale(0.985)`; `[data-active="true"]` → `border-ink` + `ink/6%` |
| Primary | `.btn.btn-primary` | `background/border var(--ink)`, `color var(--page)`, weight 500; hover `ink/88%` |
| Danger (outline) | `.btn.btn-danger` | `border/text var(--signal)`; hover `background signal/12%` |
| Danger (solid) | `.btn.btn-solid-danger` | `background/border var(--signal)`, `color #fff`, weight 500 |

Sizes are utilities, not variants: `min-h-12` (48px primary submits), `min-h-11` (44px), `min-h-10`
(40px), `w-full`, `disabled:opacity-40`. Real examples: `components/TradeForm.tsx`,
`components/SubmitButton.tsx`, `components/DeleteTradeDrawer.tsx`,
`components/analytics/TradeQuickView.tsx`.

**Anatomy.** Optional leading icon (`h-4 w-4`, stroke 1.5) + uppercase tracked label. Gap `0.5rem`.

**Do / don't.** Do keep one primary per view. Don't invent new variants; compose outline + a tint.
Don't use sentence case in a button.

#### shadcn base-nova — `components/ui/button.tsx`

Used for dialog close and a few primitive slots. CVA base: `group/button inline-flex shrink-0
items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium
whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring
focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px
disabled:pointer-events-none disabled:opacity-50 …` (`rounded-lg` → 0).

| Variant | Classes |
| --- | --- |
| `default` | `bg-primary text-primary-foreground hover:bg-primary/80` |
| `outline` | `border-border bg-background hover:bg-muted hover:text-foreground …` |
| `secondary` | `bg-secondary text-secondary-foreground hover:bg-[color-mix(…)]` |
| `ghost` | `hover:bg-muted hover:text-foreground …` |
| `destructive` | `bg-destructive/10 text-destructive hover:bg-destructive/20 …` |
| `link` | `text-primary underline-offset-4 hover:underline` |

| Size | Classes |
| --- | --- |
| `default` | `h-8 gap-1.5 px-2.5` |
| `xs` | `h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs` |
| `sm` | `h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem]` |
| `lg` | `h-9 gap-1.5 px-2.5` |
| `icon` / `icon-xs` / `icon-sm` / `icon-lg` | `size-8` / `size-6` / `size-7` / `size-9` |

Because `--radius-*` is `0rem`, all of the above render square.

### 3.2 Text fields

No wrapper component — the recipe **is** the `.field` class (`app/globals.css`). Source examples:
`components/TradeForm.tsx`, `components/EditTradeForm.tsx`, `app/(auth)/login/page.tsx`,
`components/OpenPositions.tsx`.

| Property | Value |
| --- | --- |
| Base class | `.field` |
| Size | `width:100%; min-height:2.75rem; padding:0 0.875rem` |
| Border / bg | `1px solid var(--hair)` / `background: var(--page)` |
| Text | `--font-data`, `font-size: 1rem`, `font-variant-numeric: tabular-nums`, `color: var(--ink)` |
| Placeholder | `color-mix(in srgb, var(--ink) 35%, transparent)` |
| Focus | `border-color: var(--ink)` (no ring); transition `border-color 150ms, background-color 150ms` |
| Textarea | add `h-auto resize-none py-3 font-sans leading-relaxed` |
| Label | `<label class="spec-label mb-2 block">` + optional `<span class="text-dim">/ opt</span>` |

**Anatomy.** Label (microlabel) → control → optional hint. Stack with `space-y-4`/`gap-4`.

### 3.3 Select and temporal inputs

- **Select** adds `.field-select`: `appearance:none` + a CSS-gradient caret at
  `calc(100% - 18px)` and `padding-right:2.25rem`.
- **Date / time / datetime-local** (`TradeForm`, `EditTradeForm`): `.field[type="date"|"time"|
  "datetime-local"]` strips native appearance and normalizes the `::-webkit-datetime-edit*` /
  `::-webkit-date-and-time-value` shadow parts, moving the horizontal inset into the shadow area.
  Keep this if targeting iOS Safari; it fixes the value rendering smaller in the system font.

### 3.4 Checkbox / toggle

**No shared component.** The pattern is a button acting as a toggle (`components/TradeForm.tsx`):

```
flex w-full items-center gap-3 border border-hair px-3 py-3 text-left transition-colors
  ├─ box:  flex h-5 w-5 items-center justify-center border border-hair-strong text-ink
  │        (renders a ✓ glyph when on)
  └─ caption: .spec-label-strong
```

**Inferred** as a reusable recipe; adopt this rather than a native checkbox for visual consistency.

### 3.5 Segmented control

Two (or more) square cells in a bordered track (`components/TradeForm.tsx`):

```
grid grid-cols-2 border border-hair
  cell: min-h-11 font-data text-xs uppercase tracking-[0.14em] text-dim transition-colors
        data-[active=true]:bg-ink data-[active=true]:font-semibold data-[active=true]:text-page
  + border-l border-hair on every cell after the first
```

**Inferred** as a reusable recipe. This is the canonical "choose one of few" control.

### 3.6 Panels and surfaces

Two surface patterns:

**Plain panel (most common):** `border border-hair bg-panel p-5 sm:p-6`. Empty state uses
`p-12 text-center`. Add `.reg-marks` for corner registration ticks.

**`Panel` wrapper** over shadcn `Card` — `components/analytics/Panel.tsx`:

```
<Card className="reg-marks gap-0 overflow-visible border border-hair bg-panel py-0 ring-0">
  <CardHeader className="mb-0 flex flex-col gap-1 border-b border-hair px-5 py-4
    sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
    <CardTitle className="spec-label-strong">{title}</CardTitle>
    <span className="spec-label">{meta}</span>
  </CardHeader>
  <CardContent className="px-5 py-5 sm:px-6 sm:py-6">{children}</CardContent>
</Card>
```

shadcn `Card` base (`components/ui/card.tsx`): `group/card flex flex-col gap-(--card-spacing)
overflow-hidden rounded-xl bg-card py-(--card-spacing) text-sm text-card-foreground ring-1
ring-foreground/10 [--card-spacing:--spacing(4)]` → radius 0, ring `--foreground/10`.

**Panel header pattern.** Section title (`.spec-label-strong`) on the left, meta (`.spec-label`) on
the right, `border-b border-hair pb-3`. Use this everywhere a titled block appears.

### 3.7 KPI metric card

The canonical small data card (`components/analytics/KpiStrip.tsx`, `StatsBar.tsx`, `StatsReel.tsx`):

```
border border-hair bg-panel px-3.5 py-3.5
  label: .spec-label
  value: .data mt-2 text-xl font-semibold  (+ text-gain|text-loss|text-be)
  sub:   mt-auto/pt-2 font-data text-[10px] text-dim
```

Grids: 2 cols mobile → 3 (`sm`) → 6 (`lg`), `gap-3`. The Stat value is always `.data` (tabular).

### 3.8 Stamps, chips, badges

| Element | Class | Spec | Use |
| --- | --- | --- | --- |
| Stamp | `.stamp` | inline-flex, `1px solid currentColor`, 9px, `0.14em`, uppercase, padding `.2rem .4rem` | Direction (`long`/`short`), status (`Open`) |
| Chip | `.chip` | inline-flex, `min-h-2rem`, `border-hair`, 10px, `0.12em`, uppercase, `text-dim`; `[data-active=true]` → `bg-ink text-page` weight 500 | Filter / preset toggles |
| Badge | `components/ui/badge.tsx` | base-nova CVA, `rounded-4xl` → 0 | Analytics legends only |

The app's inline tags are **not** `Badge`. Use `.stamp` for direction/status and `.chip` for
toggles. `Badge` variants: `default`, `secondary`, `destructive`, `outline`, `ghost`, `link`.

### 3.9 Tables and lists

`components/TradeList.tsx`, `components/TradeTicket.tsx`, `components/SwipeRow.tsx`.

**Desktop table.** `hidden w-full table-fixed border-collapse text-sm sm:table`.
Header row `border-b border-hair`, `th` = `.spec-label py-3 font-normal` + `text-left`/`text-right`.
Body row `cursor-pointer border-b border-hair transition-colors hover:bg-ink/5`. Cells `py-3.5`;
dates `font-data text-xs text-dim`; symbol `.data font-semibold tracking-tight`; direction
`font-data text-[11px] uppercase text-gain|text-loss`; numerics `.data text-right`; P&L
`.data text-right font-semibold` + `text-gain|text-loss|text-be`.

**Mobile ticket list.** `divide-y divide-hair border-y border-hair sm:hidden`. Each row is a
`TradeTicket` (`px-1 py-4 … active:bg-ink/5`): symbol + direction stamp + optional `Open` stamp on
one line, `.data` P&L right-aligned, a `font-data 10px uppercase text-dim` meta line, an `.data`
entry/exit/size line, optional context chips, and a `line-clamp-2` note.

**Swipe row.** `SwipeRow` reveals a 128px action rail on left-swipe: Edit (`bg-panel-2`,
`text-ink`) and Delete (`border-loss bg-signal/10 text-loss`). Actions are `h-full flex-1` columns
with 10px uppercase labels. One row open at a time (parent owns state). A completed drag
suppresses the row's navigation click.

### 3.10 Tabs

shadcn `Tabs` (`components/ui/tabs.tsx`). List base: `group/tabs-list inline-flex w-fit
items-center justify-center rounded-lg p-[3px] text-muted-foreground
group-data-horizontal/tabs:h-8 …` (`default` = `bg-muted`; `line` = `gap-1 bg-transparent`).
Trigger: `relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5
rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium whitespace-nowrap
text-foreground/60 … data-active:bg-background data-active:text-foreground`; the `line` variant
draws a `after:bg-foreground` underline. Radii resolve to 0. Used in the mobile analytics
dashboard.

### 3.11 Dialog and Drawer

Chosen by viewport (`components/analytics/TradeQuickView.tsx`, `TradeForm.tsx`,
`ProfileMenuPanel.tsx`: mobile → `Drawer`, desktop → `Dialog`).

**Dialog** — `components/ui/dialog.tsx`.

| Slot | Classes (essentials) |
| --- | --- |
| Overlay | `fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 …` |
| Content | `fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 … sm:max-w-sm data-open:…zoom-in-95 …` |
| Title | `font-heading text-base leading-none font-medium` |
| Description | `text-sm text-muted-foreground` |
| Footer | `-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end` |
| Close | ghost `Button size="icon-sm"`, `absolute top-2 right-2` |

App override (`TradeQuickView`, `TradeForm`, `ProfileMenuPanel`): `max-w-md/lg gap-0 border
border-hair bg-panel p-0 ring-0`, header `border-b border-hair px-5 py-4 text-left`, body
`max-h-[65vh] overflow-y-auto px-5 py-5`, footer `border-t border-hair px-5 py-4` with
`btn btn-primary min-h-11/12`.

**Drawer** (bottom sheet) — `components/ui/drawer.tsx`. Popup base: `bg-popover
text-popover-foreground`, `data-[swipe-direction=down]:rounded-t-xl
data-[swipe-direction=down]:border-t`, 450ms cubic-bezier, swipe-to-dismiss, optional
`showSwipeHandle` (a `h-1 w-24 rounded-full bg-muted` grabber). App override: `border-t border-hair
bg-panel text-ink`; header `border-b border-hair px-5 py-4 text-left`; body `overflow-y-auto px-5
py-5`; footer `border-t border-hair px-5 py-4` with `btn btn-primary min-h-12 flex-1` +
`btn min-h-12 flex-1`.

**Drawer header pattern.** Eyebrow `.spec-label-strong` (e.g. `Account`, `Quick Log`,
`Destructive`) → `display-md mt-1 text-lg text-ink` title → optional `text-sm text-dim`
description.

### 3.12 Header (PageHeader)

`components/PageHeader.tsx`. Persistent app-shell header in `app/(app)/layout.tsx`, never re-rendered
on route change.

- Root: `sticky top-0 z-30 -mx-4 mb-6 border-b border-hair px-4 [overflow-anchor:none]
  [will-change:transform] before:absolute before:inset-0 before:-z-10 before:content-['']
  before:bg-page/85 before:backdrop-blur-xl sm:mb-10`, `paddingTop: var(--sat)`,
  `view-transition-name: site-header`.
- Collapses on scroll (hysteresis: collapse past 72px down, expand past 8px up) via `py-2.5` vs
  `pt-4 pb-3`, `400ms cubic-bezier(0.32,0.72,0,1)`.
- Title: the `chrt` wordmark (`components/Wordmark.tsx` — Instrument Serif + hairline brackets);
  non-brand titles use `.display-lg`, both `lowercase`.
  Hero size `clamp(17px, calc(10vw - 14px), 30px)` → `sm:text-[44px]`; compact `text-[15px]`.
- Nav links: `font-data text-[10px] uppercase tracking-[0.14em]`, active `text-ink`, idle
  `text-dim hover:text-ink`.
- Action buttons: `flex h-9 w-9 items-center justify-center border border-hair text-dim
  transition-colors hover:border-hair-strong hover:text-ink active:scale-[0.97]`.

### 3.13 Bottom navigation and FAB

`components/BottomNav.tsx`. Mobile only (`< sm`).

- Root: `fixed inset-x-0 bottom-0 z-40 border-t border-hair [will-change:transform]
  before:absolute before:inset-0 before:-z-10 before:content-[''] before:bg-page/90
  before:backdrop-blur-xl sm:hidden`, `paddingBottom: var(--sab)`,
  `view-transition-name: bottom-dock`.
- Grid `grid-cols-5 items-stretch`; items `relative flex min-h-[3.75rem] flex-col items-center
  justify-center gap-1 font-data text-[10px] uppercase tracking-[0.12em] transition-colors`;
  active `text-ink` + `absolute inset-x-5 top-0 h-px bg-ink`; idle `text-dim`.
- Center FAB: `flex h-11 w-11 -translate-y-3 items-center justify-center rounded-full bg-ink
  text-page shadow-[0_6px_20px_rgba(0,0,0,0.45)] active:scale-95 transition-transform`.
- Hidden entirely while an input is focused (CSS `:has()`), so the soft keyboard can't be covered.

### 3.14 Profile menu

`components/ProfileMenu.tsx` + `ProfileMenuPanel.tsx`. A `variant="header"` 36px icon button and a
`variant="dock"` nav item open an account panel: avatar circle (`h-11 w-11 rounded-full bg-ink
font-data text-sm uppercase text-page` with the email initial), email, `.spec-label` "Signed in",
and a `border-t border-hair` sign-out form with `btn min-h-12 w-full`. Mobile → Drawer, desktop →
Dialog. Panel body loads on demand.

### 3.15 Toasts (Sonner)

`components/Toaster.tsx` + `components/ui/sonner.tsx`. Position `top-center`, swipe-to-dismiss
top, offset clears the safe-area top inset (`calc(var(--sat) + 24px)`). Themed via CSS variables:
`--normal-bg: var(--popover); --normal-text: var(--popover-foreground); --normal-border:
var(--border); --border-radius: var(--radius)`. Icons are lucide (`CircleCheck`, `Info`,
`TriangleAlert`, `OctagonX`, `Loader2`).

### 3.16 Progress, spinner, separator, tooltip

- **Progress** (`components/ui/progress.tsx`): track `h-1 w-full rounded-full bg-muted`; indicator
  `h-full bg-primary transition-all`.
- **Spinner** (`components/Spinner.tsx`): `inline-block animate-spin rounded-full border-2
  border-current border-t-transparent`, default `h-4 w-4`.
- **Separator** (`components/ui/separator.tsx`): `bg-border`, 1px, horizontal or vertical.
- **Tooltip** (`components/ui/tooltip.tsx`): inverted chip, `bg-foreground text-background
  rounded-md px-3 py-1.5 text-xs`, with an arrow.

### 3.17 PWA install prompt and guide

`components/PwaInstallPrompt.tsx` + `PwaInstallGuide.tsx`. Mobile-only, dismissible, persisted
(`localStorage["chrt-pwa-prompt"]`), and only when not standalone.

- Collapsed: a slim full-bleed bar pinned under the safe-area top inset:
  `fixed inset-x-0 z-30 flex items-center gap-3 border-b border-hair-strong bg-panel px-4 py-3
  text-left sm:hidden`, eyebrow "Best as an app" over a `text-sm text-ink` line, `X` dismiss.
- Expanded: a Drawer with eyebrow `Install`, `display-md` "Get chrt on your phone",
  `text-dim` body, and a warning block reusing the info-alert recipe
  (`border border-hair-strong px-4 py-3`) with a "Warning" label.
- Platform branch from `navigator.userAgent` (iPadOS-as-Mac included in iOS): **iOS** → Safari →
  Share → Add to Home Screen; **Android** → numbered steps + `Install app` primary button when a
  `beforeinstallprompt` event is captured; **other** → generic browser-menu steps.
- Numbered steps use a `h-6 w-6 border border-hair` counter. Footer is
  `flex-row gap-2.5 border-t border-hair px-5 py-4` with `btn btn-primary min-h-12 flex-1`.

`public/sw.js` is a **pass-through** service worker (no caching — chrt data is `force-dynamic`)
registered only in production, solely to unlock Chromium's `beforeinstallprompt`.

### 3.18 Stats reel

`components/StatsReel.tsx`. A mobile KPI carousel that expands into a grid. Collapsed: `flex
flex-nowrap`, cards `basis-[78%]` (→ `46%` at `sm`, `30%` at `lg`), autoplaying every 2s with a
750ms slide; expanded: `grid grid-cols-2 gap-3 sm:grid-cols-4` with a 650ms FLIP transition. Header
row shows `.spec-label` "Performance" and a "Tap to expand / Collapse" hint. Disabled under
reduced motion.

### 3.19 Charts (color usage only)

Charts are hand-drawn SVG; copy the color language, not the code.

- **Axes / gridlines:** `stroke="var(--hair-strong)"`, `strokeWidth={1}`,
  `vectorEffect="non-scaling-stroke"`.
- **Reference lines:** `stroke="var(--dim)"`, dashed.
- **Series / area:** `stroke/fill="currentColor"` at `strokeWidth={1.75}`, area `fillOpacity={0.06}`.
- **Bars by zone:** `loss: bg-signal`, `be: bg-steel`, `win: bg-ink`.
- **Legend / meta:** `.data` and `text-dim`.
- **Tooltip:** see `ChartTooltip` — inverted `bg-ink text-page` with the tooltip shadow.

---

## 4. Patterns

### 4.1 App shell

`app/(app)/layout.tsx` renders a `flex min-h-dvh flex-col` column: `PageHeader`, then
`<main class="flex-1">`, then `PwaInstallPrompt`, `BottomNav`, toasts, service worker, session
keeper. The header and dock are anchored shared elements (§2.7). The shell lives in a route group so
auth pages never download it.

### 4.2 Page shell and layout

| Primitive | Recipe | Source |
| --- | --- | --- |
| Page shell | `<div className="min-h-dvh bg-page text-ink">` | page roots |
| Content column | `mx-auto max-w-5xl px-4 pb-6 sm:pb-8 xl:max-w-6xl 2xl:max-w-7xl` | home, trades, analytics |
| Section gap | `mb-12` between major sections; `border-t border-hair pt-12` before a trailing list | home |
| Two-column home grid | `mb-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]` | home |
| Header spacing | `mb-6 sm:mb-10` under the sticky header | PageHeader |
| Auth shell | `flex min-h-screen flex-col justify-center bg-page px-5 py-10 text-ink` + `mx-auto w-full max-w-md`; login wordmark `text-[22vw] leading-none sm:text-7xl`; signup title `.display-xl lowercase text-[15vw] leading-[0.85] sm:text-6xl` | login / signup |
| Grain overlay | `.grain::after` fixed full-screen SVG noise, `opacity: var(--grain-opacity)`, `mix-blend-mode: overlay`, `z-60`, `pointer-events:none`; applied to `<body>` | layout, globals |
| Scrollbars | `.no-scrollbar` utility; global scrollbar hidden below `sm` | globals |

### 4.3 Forms and validation

- One `@container` form panel: `reg-marks border border-hair bg-panel p-5 sm:p-6`.
- Fields stack `space-y-4`/`space-y-5`; paired fields `grid gap-3`/`gap-4`.
- Panel header (`spec-label-strong` + `spec-label`) and section rules
  (`border-t border-hair pt-5`) separate groups.
- Primary submit `btn btn-primary min-h-12 w-full` (or `sm:flex-none sm:px-8` in a row); secondary
  `btn min-h-12` beside it.
- Errors are the alert recipe (§3.17 info block / §4.4 error) in `--loss` uppercase tracked.
- Optimistic/pending via `SubmitButton`: `aria-busy`, `disabled:opacity-70`, Spinner + pending text.

### 4.4 Empty / loading / error states

- **Empty (panel):** `border border-hair bg-panel p-12 text-center` with `.spec-label-strong` and
  `mt-2 text-sm text-dim`.
- **Empty (inline):** `py-10 text-center text-sm text-dim`.
- **Error alert:** `border border-loss px-4 py-3 font-data text-xs uppercase tracking-[0.1em]
  text-loss`.
- **Info alert:** same with `border-hair-strong` + `text-ink`.
- **Loading:** `Spinner` (inline) or a dim line; never a full skeleton system.

### 4.5 Data display

- **KPI strip:** grid of metric cards (§3.7), 2/3/6 columns.
- **Readout:** `border-t border-hair pt-3` with a `.spec-label-strong` + optional truncated
  hint, then `.spec-label`/`.data` pairs.
- **Numbers:** always `.data`; money `signedMoney` (`+$`/`-$`, `—` when null); compact money for
  cramped cells; R as `+2.4R`; percentages one decimal.

### 4.6 Theme mechanism

Boot script (`app/layout.tsx`) resolves `localStorage["chrt-theme"]`, applies `data-theme="paper"`
+ removes `.dark` for light, writes the cookie, and swaps `theme-color`. `lib/theme.ts` owns
`getMode`/`resolveMode`/`applyTheme`/`setMode`/`nextMode`, listens to `prefers-color-scheme` while
in `system`, and `ThemeToggle` cycles dark → light → system. `data-standalone` (set by the boot
script) scopes the top/bottom safe-area insets (§4.7).

### 4.7 Safe areas and PWA

- `--sat`, `--sab`, `--sal`, `--sar` default to `0px` (top/bottom) and `env(safe-area-inset-left/
  right)` (sides). `html[data-standalone]` sets `--sat`/`--sab` to the real `env()` values.
- `body { padding: 0 var(--sar) calc(3.75rem + var(--sab)) var(--sal) }` (bottom clearance for the
  dock); cleared at `sm`.
- Installed via `app/manifest.ts` (`display: standalone`, `theme_color #1e1e1e`) with
  `viewportFit: cover`, `interactiveWidget: resizes-content`.

---

## 5. Platform guides

The foundations are values, not CSS. Below is how each maps onto a target platform. Token names in
the left column are the canonical names from §6.

### 5.0 Mapping overview

| Canonical | Web (hex/px) | React Native | SwiftUI | Compose |
| --- | --- | --- | --- | --- |
| `page` | `#1e1e1e` | `'#1e1e1e'` | `Color(red:0.118,green:0.118,blue:0.118)` | `Color(0xFF1E1E1E)` |
| `panel` | `#262626` | `'#262626'` | `Color(red:0.149,green:0.149,blue:0.149)` | `Color(0xFF262626)` |
| `panel-2` | `#2e2e2e` | `'#2e2e2e'` | `Color(red:0.180,green:0.180,blue:0.180)` | `Color(0xFF2E2E2E)` |
| `ink` | `#e8e8e8` | `'#e8e8e8'` | `Color(red:0.910,green:0.910,blue:0.910)` | `Color(0xFFE8E8E8)` |
| `dim` | `rgba(232,232,232,.55)` | `'rgba(232,232,232,0.55)'` | `Color(.init(…).opacity(0.55))` | `Color(0xFFE8E8E8).copy(alpha = .55f)` |
| `hair` | `rgba(232,232,232,.16)` | `'rgba(232,232,232,0.16)'` | `Color(…).opacity(0.16)` | `Color(0xFFE8E8E8).copy(alpha = .16f)` |
| `hair-strong` | `rgba(232,232,232,.30)` | `'rgba(232,232,232,0.30)'` | `Color(…).opacity(0.30)` | `Color(0xFFE8E8E8).copy(alpha = .30f)` |
| `signal` | `#b5544e` | `'#b5544e'` | `Color(red:0.710,green:0.329,blue:0.306)` | `Color(0xFFB5544E)` |
| `steel` | `#8a8a85` | `'#8a8a85'` | `Color(red:0.541,green:0.541,blue:0.522)` | `Color(0xFF8A8A85)` |
| `radius` | `0` | `borderRadius: 0` | `.cornerRadius(0)` / `Rectangle()` | `RoundedCornerShape(0.dp)` |
| `border` | `1px solid hair` | `borderWidth: 1` | `Rectangle().stroke(…, lineWidth: 1)` | `Modifier.border(1.dp, …)` |
| `space-1…12` | `4px…48px` | `4…48` | `4…48` | `4.dp…48.dp` |

Paper theme is the same roles with the paper values from §2.1.

### 5.1 Web / Tailwind v4 (primary)

This repo's exact setup. See §6.3 for the `@theme inline` block.

- Colors used as utilities: `bg-page`, `text-ink`, `border-hair`, `text-dim`, `bg-panel`,
  `text-signal`, `text-gain|loss|be`.
- Radii: `--radius-*: 0rem` → every `rounded-*` renders square.
- Fonts: `--font-sans`/`--font-heading`/`--font-data` (Inter) and `--font-brand` (Instrument Serif, wordmark) via `@theme inline`.
- Motion and state rules apply verbatim (Tailwind arbitrary values like
  `ease-[cubic-bezier(0.32,0.72,0,1)]`).

### 5.2 Web / Tailwind v3

No `@theme`. Move the tokens into `theme.extend`:

- `colors.{page,panel,'panel-2',ink,dim,hair,'hair-strong',signal,steel,gain,loss,be}`
- `fontFamily.{display,sans,heading,data}`
- `borderRadius.{sm,md,lg,xl,2xl,3xl,4xl} = '0rem'`

Keep the CSS variables in `:root` / `[data-theme="paper"]` and point config values at `var(--…)`.

### 5.3 React Native

| Concern | Mapping |
| --- | --- |
| Color | Same hex strings; build a `theme` object keyed by role. |
| Dark/light | `useColorScheme()`; select the dark or paper map. Name the light mode `paper`. |
| Font | One family. Bundle Inter (`expo-font` / asset linking) and register `'Inter'`; fall back to `Platform.select({ ios: 'System', android: 'sans-serif' })`. Display and chrome titles use weight 700; the wordmark is Instrument Serif 400. |
| Tabular figures | `fontVariant: ['tabular-nums']` on every numeric `Text`. |
| Radius | `borderRadius: 0`; circles via `borderRadius: size / 2`. |
| Borders | `borderWidth: 1` (density-independent). Use `StyleSheet.hairlineWidth` only if you want a true 1-physical-pixel line. |
| Elevation | Avoid; use `panel` + `hair`. If forced, replicate the two shadows with `shadowColor:'#000', shadowOpacity:0.45, shadowRadius:10, shadowOffset:{width:0,height:10}, elevation:8` (Android). |
| Press feedback | `Pressable` + `transform: [{ scale: pressed ? 0.985 : 1 }]` and `Animated`. |
| Motion | `Animated`/`Reanimated` with the §2.7 durations and `Easing.bezier(...)` for the cubic-béziers. |
| Reduced motion | `AccessibilityInfo.isReduceMotionEnabled()` / `useReducedMotion()`. |
| Safe areas | `react-native-safe-area-context` — this maps directly to `--sat`/`--sab`. |
| Icons | `lucide-react-native`, `strokeWidth={1.5}`. |

### 5.4 SwiftUI

| Concern | Mapping |
| --- | --- |
| Color | Asset catalog color sets named by role (`Page`, `Panel`, `Ink`, …) with Any/Dark appearances = paper/dark; or `Color(red:green:blue:)`. Paper is the light appearance. |
| Font | One family. Bundle Inter and use `.custom("Inter-Regular", size:)`; fall back to `.system(...)` (SF). Display and chrome titles use weight 700; the wordmark is Instrument Serif 400. |
| Tabular figures | `.monospacedDigit()` on numeric text. |
| Radius | Default is already square for `Rectangle()`. Never apply `.cornerRadius`. |
| Borders | `.overlay(Rectangle().stroke(Color.hair, lineWidth: 1))`. |
| Elevation | None; surface + stroke. Two shadows only via `.shadow(color:radius:x:y:)`. |
| Press feedback | `ButtonStyle` applying `.scaleEffect(isPressed ? 0.985 : 1)` + `.animation`. |
| Motion | `.animation(.timingCurve(0.32, 0.72, 0, 1, duration: 0.4), value:)`; sheets use `.interactiveDismissDisabled`/detents for the bottom-sheet feel. |
| Reduced motion | `@Environment(\.accessibilityReduceMotion)`. |
| Safe areas | `.safeAreaInset(edge:)` / `GeometryProxy.safeAreaInsets` for the header/dock. |
| Capsule exception | FAB, avatars, progress, spinner use `Circle()`/`Capsule()`. |

### 5.5 Jetpack Compose

| Concern | Mapping |
| --- | --- |
| Color | `Color(0xFF1E1E1E)` etc.; expose via a `CompositionLocal` or `MaterialTheme.colorScheme` overrides (page→background, panel→surface, signal→error). |
| Dark/light | `isSystemInDarkTheme()`; dark = canonical, light = paper. |
| Font | One family. `FontFamily(Font(R.font.inter))`; fall back to `FontFamily.SansSerif`. Display and chrome titles use weight 700; the wordmark is Instrument Serif 400. |
| Tabular figures | `TextStyle(fontFeatureSettings = "tnum")`. |
| Radius | `RoundedCornerShape(0.dp)` (or omit); circles via `CircleShape`. |
| Borders | `Modifier.border(1.dp, color)`. |
| Elevation | Omit `shadow`; use surface color + border. |
| Press feedback | `Modifier.scale(if (pressed) 0.985f else 1f)` via `interactionSource`. |
| Motion | `animateFloatAsState` / `tween(durationMillis, easing = CubicBezierEasing(...))`. |
| Reduced motion | Respect `Settings.Global.ANIMATOR_DURATION_SCALE` / accessibility manager. |
| Icons | Lucide/Compose or Material Symbols with `strokeWidth` 1.5 equivalent. |

Desktop native is not a separate target: use the web stack (Electron/Tauri) and the web rules.

---

## 6. Design tokens

### 6.1 JSON

```json
{
  "color": {
    "dark": {
      "page": "#1e1e1e",
      "panel": "#262626",
      "panel-2": "#2e2e2e",
      "ink": "#e8e8e8",
      "dim": "rgba(232,232,232,0.55)",
      "hair": "rgba(232,232,232,0.16)",
      "hair-strong": "rgba(232,232,232,0.30)",
      "signal": "#b5544e",
      "steel": "#8a8a85",
      "gain": "#e8e8e8",
      "loss": "#b5544e",
      "be": "#8a8a85",
      "grain-opacity": 0.035,
      "selection-fg": "#ffffff"
    },
    "paper": {
      "page": "#e8e8e8",
      "panel": "#e0e0e0",
      "panel-2": "#d8d8d8",
      "ink": "#2e2e2e",
      "dim": "rgba(46,46,46,0.55)",
      "hair": "rgba(46,46,46,0.16)",
      "hair-strong": "rgba(46,46,46,0.32)",
      "signal": "#b04a44",
      "steel": "#6e6e69",
      "gain": "#2e2e2e",
      "loss": "#b04a44",
      "be": "#6e6e69",
      "grain-opacity": 0.05,
      "selection-fg": "#ffffff"
    }
  },
  "font": {
    "display": "var(--font-inter), ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif",
    "sans": "var(--font-inter), ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif",
    "heading": "var(--font-inter), ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif",
    "data": "var(--font-inter), ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif",
    "brand": "var(--font-instrument), \"Instrument Serif\", ui-serif, Georgia, \"Times New Roman\", serif"
  },
  "text": {
    "display-xl": { "family": "display", "weight": 700, "tracking": "-0.03em", "lineHeight": 0.9, "casing": "uppercase" },
    "display-lg": { "family": "display", "weight": 700, "tracking": "-0.028em", "lineHeight": 0.94, "casing": "uppercase" },
    "display-md": { "family": "heading", "weight": 700, "tracking": "-0.02em", "lineHeight": 1, "casing": "uppercase" },
    "wordmark": { "family": "brand", "weight": 400, "tracking": "0", "lineHeight": 1.05, "casing": "lowercase" },
    "spec-label": { "family": "data", "size": "0.625rem", "tracking": "0.16em", "lineHeight": 1, "casing": "uppercase" },
    "button": { "family": "data", "size": "0.6875rem", "tracking": "0.14em", "casing": "uppercase" },
    "chip": { "family": "data", "size": "0.625rem", "tracking": "0.12em", "casing": "uppercase" },
    "stamp": { "family": "data", "size": "0.5625rem", "tracking": "0.14em", "casing": "uppercase" },
    "stat": { "family": "data", "size": "1.25rem", "weight": 600, "figures": "tabular" },
    "big-number": { "family": "data", "size": "2.25rem", "weight": 600, "tracking": "tight", "figures": "tabular" },
    "body": { "family": "sans", "size": "0.875rem", "weight": 400 },
    "body-sm": { "family": "sans", "size": "0.75rem", "weight": 400 },
    "field": { "family": "data", "size": "1rem", "weight": 400, "figures": "tabular" }
  },
  "space": { "1": 4, "1.5": 6, "2": 8, "2.5": 10, "3": 12, "4": 16, "5": 20, "8": 32, "12": 48 },
  "size": {
    "control": 44, "submit": 48, "segment": 44, "secondary": 40,
    "icon-button": 36, "chip": 32, "dock": 60, "fab": 44, "avatar": 44, "calendar-cell": 56
  },
  "radius": { "rect": 0, "circle": "9999px" },
  "border": { "width": 1 },
  "shadow": {
    "fab": "0 6px 20px rgba(0,0,0,0.45)",
    "tooltip": "0 10px 30px rgba(0,0,0,0.45)"
  },
  "motion": {
    "duration": { "control": 150, "swipe": 200, "fade": 300, "header": 400, "sheet": 450, "dialog": 100, "page-in": 420, "page-out": 300 },
    "easing": {
      "standard": "ease",
      "swipe": "ease-out",
      "sheet": "cubic-bezier(0.22, 1, 0.36, 1)",
      "header": "cubic-bezier(0.32, 0.72, 0, 1)",
      "drawer-content": "cubic-bezier(0.45, 1.005, 0, 1.005)",
      "page": "cubic-bezier(0.4, 0, 0.2, 1)"
    },
    "press": { "button": 0.985, "toggle": 0.97, "fab": 0.95 }
  },
  "width": { "content": 1024, "content-xl": 1152, "content-2xl": 1280, "auth": 448 },
  "breakpoint": { "sm": 640, "md": 768, "lg": 1024, "xl": 1280, "2xl": 1536 }
}
```

### 6.2 CSS variables

Paste into the target app's global stylesheet.

```css
:root {
  color-scheme: dark;

  --page: #1e1e1e;
  --panel: #262626;
  --panel-2: #2e2e2e;
  --ink: #e8e8e8;
  --dim: rgba(232, 232, 232, 0.55);
  --hair: rgba(232, 232, 232, 0.16);
  --hair-strong: rgba(232, 232, 232, 0.3);
  --signal: #b5544e;
  --steel: #8a8a85;
  --gain: var(--ink);
  --loss: var(--signal);
  --be: var(--steel);
  --grain-opacity: 0.035;

  /* Safe-area insets. Zero top/bottom in a browser tab; real env() in the
     installed app (see html[data-standalone]). */
  --sat: 0px;
  --sab: 0px;
  --sal: env(safe-area-inset-left);
  --sar: env(safe-area-inset-right);

  /* shadcn token bridge */
  --background: var(--page);
  --foreground: var(--ink);
  --card: var(--panel);
  --card-foreground: var(--ink);
  --popover: var(--panel);
  --popover-foreground: var(--ink);
  --primary: var(--ink);
  --primary-foreground: var(--page);
  --secondary: color-mix(in srgb, var(--ink) 10%, transparent);
  --secondary-foreground: var(--ink);
  --muted: color-mix(in srgb, var(--ink) 8%, transparent);
  --muted-foreground: var(--dim);
  --accent: color-mix(in srgb, var(--ink) 12%, transparent);
  --accent-foreground: var(--ink);
  --destructive: var(--signal);
  --border: var(--hair);
  --input: var(--hair);
  --ring: var(--ink);
  --radius: 0rem;
  --sidebar: var(--panel);
  --sidebar-foreground: var(--ink);
  --sidebar-primary: var(--ink);
  --sidebar-primary-foreground: var(--page);
  --sidebar-accent: color-mix(in srgb, var(--ink) 10%, transparent);
  --sidebar-accent-foreground: var(--ink);
  --sidebar-border: var(--hair);
  --sidebar-ring: var(--ink);
}

html[data-standalone] {
  --sat: env(safe-area-inset-top);
  --sab: env(safe-area-inset-bottom);
}

[data-theme="paper"] {
  color-scheme: light;

  --page: #e8e8e8;
  --panel: #e0e0e0;
  --panel-2: #d8d8d8;
  --ink: #2e2e2e;
  --dim: rgba(46, 46, 46, 0.55);
  --hair: rgba(46, 46, 46, 0.16);
  --hair-strong: rgba(46, 46, 46, 0.32);
  --signal: #b04a44;
  --steel: #6e6e69;
  --grain-opacity: 0.05;
}
```

### 6.3 Tailwind v4 `@theme inline`

Append after the variable blocks. Exact mapping from `app/globals.css`.

```css
@theme inline {
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, -apple-system,
    BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-heading: var(--font-inter), ui-sans-serif, system-ui, -apple-system,
    BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-display: var(--font-inter), ui-sans-serif, system-ui, -apple-system,
    BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-data: var(--font-inter), ui-sans-serif, system-ui, -apple-system,
    BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  /* Brand/logo register only (the `chrt` wordmark). */
  --font-brand: var(--font-instrument), "Instrument Serif", ui-serif, Georgia,
    "Times New Roman", serif;

  --color-page: var(--page);
  --color-panel: var(--panel);
  --color-panel-2: var(--panel-2);
  --color-ink: var(--ink);
  --color-dim: var(--dim);
  --color-hair: var(--hair);
  --color-hair-strong: var(--hair-strong);
  --color-signal: var(--signal);
  --color-steel: var(--steel);
  --color-gain: var(--gain);
  --color-loss: var(--loss);
  --color-be: var(--be);

  --color-sidebar-ring: var(--sidebar-ring);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar: var(--sidebar);
  --color-ring: var(--ring);
  --color-input: var(--input);
  --color-border: var(--border);
  --color-destructive: var(--destructive);
  --color-accent-foreground: var(--accent-foreground);
  --color-accent: var(--accent);
  --color-muted-foreground: var(--muted-foreground);
  --color-muted: var(--muted);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-secondary: var(--secondary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary: var(--primary);
  --color-popover-foreground: var(--popover-foreground);
  --color-popover: var(--popover);
  --color-card-foreground: var(--card-foreground);
  --color-card: var(--card);
  --color-foreground: var(--foreground);
  --color-background: var(--background);

  --radius-sm: 0rem;
  --radius-md: 0rem;
  --radius-lg: 0rem;
  --radius-xl: 0rem;
  --radius-2xl: 0rem;
  --radius-3xl: 0rem;
  --radius-4xl: 0rem;
}
```

---

## 7. Anti-patterns and what not to copy

### 7.1 Never do these

- **No green.** Positive P&L is `--ink`, not green. No second accent color.
- **No rounded rectangles.** Radius 0 unless it is a true circle.
- **No drop shadows** on cards, buttons, bars, or menus. Two shadows exist, both listed in §2.5.
- **No filled color banners** for errors. Border + colored text only.
- **No sentence-case micro-labels or buttons.** Labels are uppercase with positive tracking.
- **No proportional figures** for money/metrics. Always tabular.
- **No removing focus styles.** Replace, don't delete.
- **No mid-tone or gradient backgrounds.** `--page` or `--panel` only.
- **No decorative color.** If a color carries no information, remove it.

### 7.2 Do not copy from this repo

- Routes, layouts, nav IA, and page grids (`/`, `/trades`, `/analytics`, `/login`, `/signup`).
- Server actions, `lib/db`, Supabase clients, price polling, timezone/date logic, auth flow.
- Business copy and the data model (`Trade`, symbols, P&L math, R-multiple, stats).
- The `.grain` layer if the target can't afford a fixed full-screen blend layer.
- The temporal-input (`datetime-local`) normalization unless targeting mobile Safari.
- Analytics chart internals (`EquityCurve`, `RDistribution`, `DailyPnlCalendar`) — copy their color
  usage, not their SVG code.

---

## 8. Appendix

### 8.1 Component classes to paste (`@layer components`)

Port these from `app/globals.css` so the Spec Sheet classes exist: `.display-xl`, `.display-lg`,
`.display-md`, `.wordmark`, `.spec-label`, `.spec-label-strong`, `.data`, `.panel`, `.hairline`,
`.reg-marks`, `.btn`, `.btn-primary`, `.btn-danger`, `.btn-solid-danger`, `.field`, `.field-select`,
the temporal-input normalization, `.stamp`, `.chip`. Plus `@layer utilities` `.no-scrollbar` and
`.grain`, and the base layer (selection, reduced motion, body padding).

### 8.2 `cn()` + primitives (matching this repo)

Install: `npm i cn class-variance-authority @base-ui/react lucide-react sonner` (and
`tailwindcss@^4 @tailwindcss/postcss`). `cn` is imported from the `"cn"` package exactly as this
repo does.

```ts
// lib/utils.ts — re-export so app imports stay conventional
export { cn } from "cn";
```

```tsx
// components/ui/button.tsx — custom Spec Sheet button (dominant in this repo)
import * as React from "react";
import { cn } from "cn";

type ButtonVariant = "outline" | "primary" | "danger" | "solid-danger";
type ButtonSize = "sm" | "md" | "lg";

const base =
  "btn inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none";

const variantClass: Record<ButtonVariant, string> = {
  outline: "",
  primary: "btn-primary",
  danger: "btn-danger",
  "solid-danger": "btn-solid-danger",
};

const sizeClass: Record<ButtonSize, string> = {
  sm: "min-h-10",
  md: "min-h-11",
  lg: "min-h-12",
};

export function Button({
  variant = "outline",
  size = "lg",
  className,
  ...props
}: React.ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      className={cn(base, variantClass[variant], sizeClass[size], className)}
      {...props}
    />
  );
}
```

```tsx
// components/ui/input.tsx — .field recipe
import * as React from "react";
import { cn } from "cn";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn("field", className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn("field h-auto resize-none py-3 font-sans leading-relaxed", className)}
      {...props}
    />
  );
}

export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return <select className={cn("field field-select", className)} {...props} />;
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="spec-label mb-2 block">
        {label} {hint && <span className="text-dim">{hint}</span>}
      </label>
      {children}
    </div>
  );
}
```

```tsx
// components/ui/card.tsx — plain Spec Sheet panel
import * as React from "react";
import { cn } from "cn";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("border border-hair bg-panel p-5 sm:p-6", className)}
      {...props}
    />
  );
}

export function PanelHeader({
  title,
  meta,
  className,
}: {
  title: string;
  meta?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-5 flex items-center justify-between border-b border-hair pb-3",
        className
      )}
    >
      <span className="spec-label-strong">{title}</span>
      {meta && <span className="spec-label">{meta}</span>}
    </div>
  );
}
```

### 8.3 Theme boot (web)

```html
<script>
(function () {
  try {
    var m = localStorage.getItem("chrt-theme") || "system";
    if (m === "paper") m = "light";
    var l = m === "light" ||
      (m === "system" && window.matchMedia &&
       window.matchMedia("(prefers-color-scheme: light)").matches);
    var r = document.documentElement;
    if (l) { r.setAttribute("data-theme", "paper"); r.classList.remove("dark"); r.style.colorScheme = "light"; }
    else { r.removeAttribute("data-theme"); r.classList.add("dark"); r.style.colorScheme = "dark"; }
    document.cookie = "chrt-theme=" + m + ";path=/;max-age=31536000;samesite=lax";
    var t = document.querySelector('meta[name="theme-color"]');
    if (t) t.setAttribute("content", l ? "#e8e8e8" : "#1e1e1e");
  } catch (e) {}
  try {
    var sa = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
    if (sa || navigator.standalone === true) document.documentElement.setAttribute("data-standalone", "");
  } catch (e) {}
})();
</script>
```

### 8.4 Checklist for a new surface

1. Ground is `--page`; raised blocks are `--panel` with a `1px --hair` border.
2. Labels are uppercase, tracked, `--dim` (strong labels `--ink`).
3. Every number is `.data` (tabular).
4. Radii are 0; circles only for the allowed list.
5. Exactly one accent (`--signal`), used for loss/danger/live.
6. Control heights: 44px (48px primary), target ≥ 40px.
7. Motion: 150ms controls, custom curves for sheets/header; reduced-motion guard on.
8. Focus is visible in `--ink`; never removed.
9. Dark canonical, paper flip, with a pre-paint theme boot.
10. No new shadows, colors, or corner radii.
