# chrt — Portable Design System

Extracted from this repository so the visual style can be transplanted into another Next.js app
**without** copying application behavior. Everything below is derived from real, used source — not
theme keys that are declared but never applied.

Provenance (source of truth in this repo):

| Concern | File |
| --- | --- |
| All design tokens, base layer, component classes, utilities | `app/globals.css` |
| Font wiring, `<html>` theme class, grain layer | `app/layout.tsx` |
| Theme resolution / persistence (dark ⇄ paper) | `lib/theme.ts` |
| shadcn config (style, aliases, icon library) | `components.json` |
| Framework + Tailwind deps | `package.json` |
| Shared primitives (base-nova) | `components/ui/*.tsx` |

> **The UI has two layers.** The dominant, identity-defining layer is a hand-written "Spec Sheet"
> system of CSS component classes in `app/globals.css` (`.btn`, `.field`, `.panel`, `.spec-label`,
> `.stamp`, `.chip`, `.data`, `.display-*`, `.wordmark`, `.reg-marks`, `.grain`) combined with
> Tailwind utilities over semantic color tokens (`bg-page`, `text-ink`, `border-hair`, …). The
> second layer is a set of shadcn **base-nova** primitives under `components/ui/` that are imported
> sparingly and restyled with the same tokens. When the two disagree, the Spec Sheet layer wins.

---

## 1. Stack

| Item | Value | Source |
| --- | --- | --- |
| Framework | Next.js `16.3.4`, App Router, React Server Components | `package.json` |
| React | `19.2.8` | `package.json` |
| Language | TypeScript `^5` | `package.json` |
| Tailwind | **v4** (`tailwindcss@^4`, `@tailwindcss/postcss@^4`) | `package.json` |
| CSS approach | **CSS-first, no config file.** `@import "tailwindcss"` + `@theme inline` + CSS variables + `@layer components`/`utilities`, consumed via utility classes. No CSS Modules, no `tailwind.config.*`. | `app/globals.css`, `postcss.config.mjs` |
| Extra CSS imports | `tw-animate-css` (enter/exit animations), `shadcn/tailwind.css` | `app/globals.css:2-3` |
| Dark variant | `@custom-variant dark (&:is(.dark *));` — but the app primarily flips via `[data-theme="paper"]` | `app/globals.css:5` |
| Class merge helper | `cn` **from the `"cn"` package** (shadcn's tailwind-merge/clsx replacement). There is **no** `@/lib/utils`. | `components/ui/*.tsx` |
| UI primitives | `@base-ui/react` (base-nova style shadcn), `lucide-react` icons, `sonner` toasts, `embla-carousel-react`, `class-variance-authority` | `package.json`, `components.json` |
| shadcn config | `style: "base-nova"`, `baseColor: "neutral"`, `cssVariables: true`, `rsc: true`, `tsx: true`, icon library `lucide` | `components.json` |

### Fonts

| Token | Stack | Loading |
| --- | --- | --- |
| `--font-sans` | `"Helvetica Neue", Helvetica, Arial, system-ui, -apple-system, BlinkMacSystemFont, sans-serif` | system stack (no loader) |
| `--font-heading` | same as `--font-sans` | system stack |
| `--font-mono` | `var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace` | `Geist_Mono` from `next/font/google`, `subsets:["latin"]`, `display:"swap"`, exposed as `--font-geist-mono` and applied on `<html>` | 

- `app/layout.tsx:9-13` defines the Geist Mono loader; `app/layout.tsx:47` puts `${geistMono.variable}` on `<html>`.
- `html { font-family: var(--font-sans) }` (`app/globals.css:158`); body is antialiased and uses
  `text-rendering: optimizeLegibility` (`app/globals.css:163-167`).
- Fallback policy: Helvetica Neue first on every platform; Geist Mono degrades to the OS monospace
  stack. Headings are intentionally **not** a second typeface — they reuse Helvetica Neue.

### Theme mechanism (both modes)

- **Dark is canonical**: `:root` sets `color-scheme: dark` and the dark palette. `app/layout.tsx`
  adds `class="dark"` when dark.
- **Light = "paper"**: `[data-theme="paper"]` sets `color-scheme: light` and flips the greyscale
  values; `lib/theme.ts` also removes `.dark` and swaps the `<meta name="theme-color">`.
- A blocking boot script (`app/layout.tsx:35`, `themeBoot`) reads `localStorage["chrt-theme"]`
  (`dark` | `light` | `system`), resolves the device scheme, applies `data-theme="paper"`, and
  writes a `chrt-theme` cookie so SSR matches. Persist the same way if you port it.
- Dark `themeColor` `#1e1e1e`; paper `#e8e8e8` (`app/layout.tsx:31`, `lib/theme.ts:60-63`).

---

## 2. Tokens

### 2.1 Color

The palette is a small greyscale ramp plus a single red signal. Values are CSS variables overridden
by `[data-theme="paper"]`.

| Token | Dark `:root` | Paper `[data-theme="paper"]` | Tailwind utility | Used for |
| --- | --- | --- | --- | --- |
| `--page` | `#1e1e1e` | `#e8e8e8` | `bg-page`, `text-page` | App/page background; inverse text on ink fills |
| `--panel` | `#262626` | `#e0e0e0` | `bg-panel` | Cards, panels, drawers, toolbars |
| `--panel-2` | `#2e2e2e` | `#d8d8d8` | `bg-panel-2` | Swipe-action rail, secondary surface |
| `--ink` | `#e8e8e8` | `#2e2e2e` | `bg-ink`, `text-ink` | Primary text; solid control/fill color |
| `--dim` | `rgba(232,232,232,.55)` | `rgba(46,46,46,.55)` | `text-dim` | Secondary/muted text, labels |
| `--hair` | `rgba(232,232,232,.16)` | `rgba(46,46,46,.16)` | `border-hair`, `divide-hair` | Default 1px borders/dividers |
| `--hair-strong` | `rgba(232,232,232,.3)` | `rgba(46,46,46,.32)` | `border-hair-strong` | Emphasis borders, hover, registration marks |
| `--signal` | `#b5544e` | `#b04a44` | `bg-signal`, `text-signal` | Accent + destructive red |
| `--steel` | `#8a8a85` | `#6e6e69` | `bg-steel`, `text-steel` | Neutral mid (charts/break-even) |
| `--gain` | `var(--ink)` | `var(--ink)` | `text-gain` | Positive P&L (greyscale, not green) |
| `--loss` | `var(--signal)` | `var(--signal)` | `text-loss` | Negative P&L |
| `--be` | `var(--steel)` | `var(--steel)` | `text-be` | Break-even |
| `--grain-opacity` | `0.035` | `0.05` | — | Film-grain overlay strength |

Hard-coded colors used directly:

| Value | Where | Purpose |
| --- | --- | --- |
| `#fff` | `::selection` (`app/globals.css:174`) | Selection text |
| `#fff` | `.btn-solid-danger` color | Text on solid red |
| `bg-black/10` | Dialog / Drawer overlay | Scrim |
| `rgba(0,0,0,0.45)` | BottomNav FAB, ChartTooltip shadow | The only two shadows |
| `bg-ink/5`, `bg-ink/6`, `bg-ink/10`, `bg-ink/12` | row hover, btn hover, secondary/accent | Alpha tints via `color-mix`/opacity |

#### shadcn token bridge (re-points primitives at the palette)

Defined in `:root` only (`app/globals.css:28-55`) and exposed in `@theme inline`.

| Token | Value | Maps to |
| --- | --- | --- |
| `--background` / `--foreground` | `var(--page)` / `var(--ink)` | page bg / primary text |
| `--card`, `--popover` / `-foreground` | `var(--panel)` / `var(--ink)` | surfaces |
| `--primary` / `--primary-foreground` | `var(--ink)` / `var(--page)` | solid default button |
| `--secondary` | `color-mix(in srgb, var(--ink) 10%, transparent)` | subtle fill |
| `--muted` / `--muted-foreground` | `color-mix(in srgb, var(--ink) 8%, transparent)` / `var(--dim)` | muted surfaces/text |
| `--accent` / `--accent-foreground` | `color-mix(in srgb, var(--ink) 12%, transparent)` / `var(--ink)` | hover/active |
| `--destructive` | `var(--signal)` | danger |
| `--border`, `--input` | `var(--hair)` | borders |
| `--ring` | `var(--ink)` | focus ring |
| `--radius` | `0rem` | global radius (see 2.4) |
| `--sidebar*` | panel / ink / hair variants | sidebar (declared, no sidebar in this app) |

### 2.2 Typography

Families: sans/heading = Helvetica Neue stack; mono = Geist Mono (see §1).

| Role | Class / utility | Family | Size | Weight | Line-height | Tracking | Transform |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Display XL | `.display-xl` | heading | inherit | 700 | `0.9` | `-0.03em` | uppercase |
| Display LG | `.display-lg` | heading | inherit | 700 | `0.94` | `-0.028em` | uppercase |
| Display MD | `.display-md` | heading | inherit | 700 | `1` | `-0.02em` | uppercase |
| Wordmark | `.wordmark` | heading | inherit | 700 | `0.9` | `-0.035em` | **lowercase** |
| Page title (hero) | inline in `PageHeader.tsx:83-87` | heading | `clamp(17px, calc(10vw - 14px), 30px)` → `sm:text-[44px]`; compact `text-[15px]` | inherited (700 via `.display-lg`/`.wordmark`) | `0.9–0.94` | `-0.028em…-0.035em` | lowercase on `h1` |
| Large data number | `font-heading text-4xl font-extrabold tracking-tight tabular-nums` | heading | `2.25rem` (36px) | 800 | Tailwind `text-4xl` | `tracking-tight` | — |
| Stat value | `.data text-xl font-semibold` | mono | `1.25rem` (20px) | 600 | — | tabular | — |
| Panel/body default | `text-sm` (Card base) | sans | `0.875rem` (14px) | 400 | Tailwind `leading` | — | — |
| Section label | `.spec-label` | mono | `0.625rem` (10px) | 400 | `1` | `0.16em` | uppercase, `--dim` |
| Section label strong | `.spec-label-strong` | mono | `0.625rem` (10px) | 400 | `1` | `0.16em` | uppercase, `--ink` |
| Data / numeric | `.data` | mono | inherit | inherit | — | — | `tabular-nums`, `font-feature-settings:"tnum" 1` |
| Caption / nav label | utility | mono | `text-[10px]` / `text-[11px]` | 400 | — | `0.12em–0.16em` | uppercase |
| Symbol / quote | `font-heading font-bold tracking-tight` | heading | `text-lg` (18px) | 700 | — | tight | — |
| Small body | utility | sans | `text-xs` (12px) | 400 | `leading-relaxed` | — | — |
| Button label | `.btn` | mono | `0.6875rem` (11px) | 400 (500 for primary/solid) | — | `0.14em` | uppercase |
| Stamp | `.stamp` | mono | `0.5625rem` (9px) | 400 | `1` | `0.14em` | uppercase |
| Chip | `.chip` | mono | `0.625rem` (10px) | 400 (500 active) | — | `0.12em` | uppercase |

Dominant weights: **400** body/labels, **500** control labels and active chips, **600** data
values, **700–800** headings/symbols. There are no 300/900 weights in use.

### 2.3 Spacing scale (actually used)

Tailwind's 4px base. Observed values, most → least frequent:

| Utility | px | Typical use |
| --- | --- | --- |
| `gap-1` / `gap-1.5` | 4 / 6 | icon+label, chip rows |
| `gap-2` / `gap-2.5` | 8 / 10 | button rows, tight stacks |
| `gap-3` | 12 | form grids, KPI grids |
| `gap-4` / `gap-5` | 16 / 20 | form fields, drawer sections |
| `gap-8` | 32 | home two-column grid |
| `p-4` / `py-3.5` | 16 / 14 | panel padding, table cells |
| `p-5 sm:p-6` | 20 / 24 | primary panel/form padding |
| `p-12` | 48 | empty-state panel |
| `px-4` | 16 | page gutter (also `sm:px-6` inside panels) |
| `px-5` / `px-6` | 20 / 24 | drawer/dialog header+body |
| `mb-6 sm:mb-10` | 24 / 40 | under page header |
| `mb-12` | 48 | between major sections |
| `mt-5` / `pt-4` / `pt-5` | 20 / 16 / 20 | form/footer separation |

Control/device metrics that behave like spacing: `.btn`/`.field` `min-height: 2.75rem` (44px);
`min-h-12` = 48px (primary submit); `min-h-11` = 44px (segmented controls); `min-h-10` = 40px;
`h-9` = 36px (header icon buttons); bottom dock `min-h-[3.75rem]` (60px).

### 2.4 Radii

| Token | Value | Notes |
| --- | --- | --- |
| `--radius-sm/md/lg/xl/2xl/3xl/4xl` | all `0rem` | `app/globals.css:124-130` |
| `--radius` (shadcn) | `0rem` | global |
| `rounded-full` | full | **exception** — reserved for circles only |

Practical rule: **everything is square.** Even though primitives carry `rounded-lg`/`rounded-xl`
(Button, Card, Dialog) they resolve to `0`. The only round shapes are circular affordances:
BottomNav FAB (`h-11 w-11 rounded-full`), `Progress` track/indicator, `Spinner`, the live pulse dot
(`h-1.5 w-1.5 rounded-full`), `DrawerSwipeHandle ::after`, carousel dots. Do not introduce rounded
corners on rectangles when porting.

### 2.5 Shadows / elevation

| Token / utility | Value | Where |
| --- | --- | --- |
| FAB | `shadow-[0_6px_20px_rgba(0,0,0,0.45)]` | `components/BottomNav.tsx:67` |
| Chart tooltip | `shadow-[0_10px_30px_rgba(0,0,0,0.45)]` | `components/analytics/ChartTooltip.tsx:21` |
| shadcn tabs active | `shadow-sm` (resolves near-flat) | `components/ui/tabs.tsx` |

Elevation is otherwise **not** done with shadow — it is done with surface color + a 1px border:
`bg-panel` + `border-hair`, or `bg-ink` + `text-page` for inverted tooltips. A ported app should
avoid adding drop shadows to cards/buttons.

### 2.6 Border widths & lines

| Pattern | Value | Where |
| --- | --- | --- |
| Default UI border | `1px solid var(--hair)` | `.panel`, `.btn`, `.field`, `.stamp`, `border-hair` |
| Emphasis border | `1px solid var(--hair-strong)` | hover states, `ChartTooltip`, reg-marks |
| Inverted border | `1px solid currentColor` | `.stamp` |
| Dividers | `border-b` / `border-t` / `divide-y` + `border-hair` | tables, lists, panel headers/footers |
| Registration marks | `1px` on a 7px corner (`--hair-strong`) | `.reg-marks` |
| Focus | `.field:focus { border-color: var(--ink) }`; shadcn `focus-visible:ring-3 ring-ring/50` | `globals.css`, `button.tsx` |

### 2.7 Breakpoints

Tailwind defaults; only these are exercised.

| Name | Min width | Used for |
| --- | --- | --- |
| (base) | `< 640px` | mobile: bottom dock visible, single column, swipe rows, ticket list, 1rem field font |
| `sm` | `640px` | **main chrome switch** — hide BottomNav, show desktop table, switch drawers→dialogs, `sm:text-[44px]` title, `sm:px-8` buttons |
| `md` | `768px` | drawer header text-align left |
| `lg` | `1024px` | home grid `grid-cols-[minmax(0,1fr)_320px]`; KPI `lg:grid-cols-6` |
| `xl` | `1280px` | page max-width bump |
| `2xl` | `1536px` | page max-width bump |
| container | `@container` | forms use `@xl:grid-cols-2`, `@4xl:grid-cols-3` (container queries, not viewport) |

### 2.8 Motion

| Context | Duration | Easing |
| --- | --- | --- |
| Controls (`.btn`, `.field`, `.chip`, links, nav) | `150ms` | `ease` |
| Row swipe settle | `200ms` | `ease-out` |
| Drawer content fade | `300ms` | `cubic-bezier(0.45, 1.005, 0, 1.005)` |
| PageHeader collapse / expand | `400ms` | `cubic-bezier(0.32, 0.72, 0, 1)` |
| Drawer popup show/hide | `450ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Drawer overlay | `450ms` | `cubic-bezier(0.32, 0.72, 0, 1)` |
| shadcn dialog open/close | `100ms` | `fade-in-0/out-0`, `zoom-in-95/out-95` (`tw-animate-css`) |
| Press feedback | immediate | `.btn:active { transform: scale(0.985) }`; toggles/FAB `active:scale-[0.97]` / `active:scale-95` |
| Stats reel autoplay | delay `2000ms`, slide `750ms`, FLIP `650ms` | `cubic-bezier(0.22, 1, 0.36, 1)` |

Global reduced-motion guard: `@media (prefers-reduced-motion: reduce)` forces
`animation:none !important; transition:none !important` on all elements (`globals.css:178-185`).
`StatsReel` also checks the media query in JS and disables autoplay.

### 2.9 Focus ring

- Custom controls (`.btn`, `.field`, chips): focus is a **border color change** — `.field:focus`
  `border-color: var(--ink)`; the base `.btn` has no visible ring (keyboards still get the shadcn
  ring where present).
- shadcn primitives: `focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50`
  with `--ring: var(--ink)`. Destructive variant uses `ring-destructive/20`.
- Never remove focus styling without a replacement border/ring; use `--ink`, not a color.

---

## 3. Component recipes

Paths are relative to the repo root. All quoted class strings are the actual source.

### Button

There are **two** buttons; application code overwhelmingly uses the custom one.

**Custom (dominant)** — `app/globals.css:288-349`. Base `.btn`:

```
inline-flex items-center justify-center gap-2
min-height: 2.75rem; padding: 0 1rem
border: 1px solid var(--hair); background: transparent; color: var(--ink)
font-mono 0.6875rem (11px); letter-spacing: 0.14em; text-transform: uppercase
transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease, transform 150ms ease
```

| Variant | Class | Additional |
| --- | --- | --- |
| Default / outline | `.btn` | hover (`@media (hover:hover)`): `border-color: --hair-strong`, `background: color-mix(in srgb, var(--ink) 6%, transparent)`; active `transform: scale(0.985)` |
| Primary | `.btn.btn-primary` | `background: var(--ink); border-color: var(--ink); color: var(--page); font-weight: 500`; hover `color-mix(in srgb, var(--ink) 88%, transparent)` |
| Danger (outline) | `.btn.btn-danger` | `border-color: var(--signal); color: var(--signal)`; hover `background: color-mix(in srgb, var(--signal) 12%, transparent)` |
| Danger (solid) | `.btn.btn-solid-danger` | `background: var(--signal); border-color: var(--signal); color: #fff; font-weight: 500` |

Sizes are applied with utilities, not variants: `min-h-12` (48px, primary submits),
`min-h-11` (44px), `min-h-10` (40px, secondary “Close at Market”), full-width via `w-full`,
`disabled:opacity-40` (custom) or `disabled:opacity-50` (shadcn). Real examples:
`components/TradeForm.tsx:604-632`, `components/SubmitButton.tsx`,
`components/DeleteTradeDrawer.tsx:...`, `components/analytics/TradeQuickView.tsx`.

**shadcn base-nova** — `components/ui/button.tsx` (used for dialog close and a couple of places).
CVA base: `group/button inline-flex shrink-0 items-center justify-center rounded-lg border
border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none
select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50
active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 …`

| Variant | Classes |
| --- | --- |
| `default` | `bg-primary text-primary-foreground hover:bg-primary/80` |
| `outline` | `border-border bg-background hover:bg-muted hover:text-foreground …` |
| `secondary` | `bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]` |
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

### Input / Textarea / Select

No component wrapper — the recipe **is** the `.field` class (`app/globals.css:351-465`); labels use
`.spec-label`. Source examples: `components/TradeForm.tsx`, `components/EditTradeForm.tsx`,
`app/login/page.tsx`, `components/OpenPositions.tsx`.

| Property | Value |
| --- | --- |
| Base class | `.field` |
| Size | `width:100%; min-height:2.75rem; padding:0 0.875rem` |
| Border / bg | `1px solid var(--hair)` / `background: var(--page)` |
| Text | `font-family: var(--font-mono); font-size: 1rem; font-variant-numeric: tabular-nums; color: var(--ink)` |
| Placeholder | `color: color-mix(in srgb, var(--ink) 35%, transparent)` |
| Focus | `border-color: var(--ink)` (no ring); transition `border-color 150ms ease, background-color 150ms ease` |
| Textarea | add `h-auto resize-none py-3 font-sans leading-relaxed` (e.g. `TradeForm.tsx:399`) |
| Select | add `.field-select` (`appearance:none` + CSS-gradient caret at `calc(100% - 18px)`, `padding-right:2.25rem`) |
| Date/time inputs | `.field[type="date"|"time"|"datetime-local"]` strips native appearance and normalizes `::-webkit-datetime-edit*` shadow parts; keep if porting to iOS Safari |
| Label | `<label class="spec-label mb-2 block">` (with `text-dim` suffix for `/ optional`) |

### Checkbox

**No shared component.** The pattern is a button acting as a toggle (`components/TradeForm.tsx:249-261`,
`403-415`): a flexible row `flex w-full items-center gap-3 border border-hair px-3 py-3 text-left
transition-colors` containing a `flex h-5 w-5 items-center justify-center border border-hair-strong
text-ink` box with a `✓` glyph, plus a `.spec-label-strong` caption. Direction selection is a
segmented two-button group (`TradeForm.tsx:467-484`) using `data-active` → `bg-ink text-page
font-semibold`. **Inferred** recipe; adopt these rather than a native checkbox.

### Card / Panel

Two surface patterns:

**Plain panel** (inline, most common): `border border-hair bg-panel p-5 sm:p-6` (e.g.
`StatsBar.tsx:123`, empty state `TradeList.tsx:43` uses `p-12 text-center`). Add `.reg-marks` for
the corner registration ticks.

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
ring-foreground/10 [--card-spacing:--spacing(4)]` (→ radius 0, ring uses `--foreground/10`).
`CardFooter` = `flex items-center rounded-b-xl border-t bg-muted/50 p-(--card-spacing)`.

### Badge

shadcn `Badge` CVA (`components/ui/badge.tsx`), used only in analytics legends
(`DailyPnlCalendar.tsx`, `RDistribution.tsx`). Base: `group/badge inline-flex h-5 w-fit shrink-0
items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5
text-xs font-medium whitespace-nowrap transition-all focus-visible:border-ring
focus-visible:ring-[3px] focus-visible:ring-ring/50 …` (`rounded-4xl` → 0).

| Variant | Classes |
| --- | --- |
| `default` | `bg-primary text-primary-foreground [a]:hover:bg-primary/80` |
| `secondary` | `bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80` |
| `destructive` | `bg-destructive/10 text-destructive … [a]:hover:bg-destructive/20` |
| `outline` | `border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground` |
| `ghost` | `hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50` |
| `link` | `text-primary underline-offset-4 hover:underline` |

The app's own inline tags are **not** `Badge`: use `.stamp` (bordered, `currentColor`, 9px) for
trade direction / status, and `.chip` (hairline border, 10px, `data-active` inverted) for filter /
preset toggles.

### Alert

**No shared Alert component.** Two inline recipes, both inferred:

- Error: `mt-6 border border-loss px-4 py-3 font-mono text-xs uppercase tracking-[0.1em] text-loss`
  (`app/login/page.tsx:23`).
- Info/message: same but `border-hair-strong` + `text-ink` (`app/login/page.tsx:29`).

For transient feedback use `sonner` (see Toaster below), not an Alert.

### Modal / Dialog / Drawer

Two base-nova primitives, chosen by viewport in `TradeForm.tsx:635-693` (mobile → Drawer, desktop →
Dialog).

**Dialog** — `components/ui/dialog.tsx`:

| Slot | Classes |
| --- | --- |
| Overlay | `fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0` |
| Content | `fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-sm data-open:…zoom-in-95 data-closed:…zoom-out-95` |
| Title | `font-heading text-base leading-none font-medium` |
| Description | `text-sm text-muted-foreground` |
| Footer | `-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end` |
| Close button | ghost `Button` `size="icon-sm"`, `absolute top-2 right-2` |

App override (`TradeForm.tsx:667`): `max-w-lg gap-0 border border-hair bg-panel p-0 sm:max-w-lg`,
header `border-b border-hair px-5 py-4 text-left`, body `max-h-[65vh] … px-5 py-5`, footer
`border-t border-hair px-5 py-4`.

**Drawer** (bottom sheet) — `components/ui/drawer.tsx`. Popup base: `bg-popover text-sm
text-popover-foreground`, `data-[swipe-direction=down]:rounded-t-xl data-[swipe-direction=down]:border-t`,
450ms cubic-bezier, swipe-to-dismiss, optional `showSwipeHandle` (a `h-1 w-24 rounded-full bg-muted`
grabber). App override: `border-t border-hair bg-panel text-ink`; header `border-b border-hair px-5
py-4 text-left`; footer `border-t border-hair px-5 py-4` with buttons `btn btn-primary min-h-12
flex-1` + `btn min-h-12 flex-1`.

### Tabs

shadcn `Tabs` (`components/ui/tabs.tsx`). List CVA base: `group/tabs-list inline-flex w-fit
items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-horizontal/tabs:h-8 …`
variant `default` = `bg-muted`, `line` = `gap-1 bg-transparent`. Trigger: `relative inline-flex
h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent
px-1.5 py-0.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all
… data-active:bg-background data-active:text-foreground`, with the line variant drawing a
`after:bg-foreground` underline. Radii resolve to 0. Used in the mobile analytics dashboard.

### Navbar / Sidebar

There is **no sidebar**. Chrome is a sticky top header plus a mobile bottom dock. Visual recipe only.

**PageHeader** — `components/PageHeader.tsx:54-133`:

- Root: `sticky top-0 z-30 -mx-4 mb-6 border-b border-hair px-4 [overflow-anchor:none]
  [will-change:transform] before:absolute before:inset-0 before:-z-10 before:content-['']
  before:bg-page/85 before:backdrop-blur-xl sm:mb-10`, with
  `paddingTop: env(safe-area-inset-top)`.
- Collapses on scroll (72px down / 8px up hysteresis) via `py-2.5` vs `pt-4 pb-3`.
- Title: `[`/`]` in `text-dim`, brand uses `.wordmark`, else `.display-lg`, both `lowercase`.
- Nav links: `font-mono text-[10px] uppercase tracking-[0.14em]`, active `text-ink`, idle
  `text-dim hover:text-ink`.
- Action buttons (theme / profile): `flex h-9 w-9 items-center justify-center border border-hair
  text-dim transition-colors hover:border-hair-strong hover:text-ink active:scale-[0.97]`. Profile
  is desktop-only in the header (`hidden sm:flex`); it opens `ProfileMenu` (drawer on mobile,
  dialog on desktop) with the account email and sign out.

**BottomNav (mobile only, `< sm`)** — `components/BottomNav.tsx:33-90`:

- Root: `fixed inset-x-0 bottom-0 z-40 border-t border-hair [will-change:transform]
  before:absolute before:inset-0 before:-z-10 before:content-[''] before:bg-page/90
  before:backdrop-blur-xl sm:hidden`, `paddingBottom: env(safe-area-inset-bottom)`.
- Item base: `relative flex min-h-[3.75rem] flex-col items-center justify-center gap-1 font-mono
  text-[10px] uppercase tracking-[0.12em] transition-colors`; active `text-ink` + an
  `absolute inset-x-5 top-0 h-px bg-ink` top hairline; idle `text-dim`. The fifth slot is the
  profile button (`ProfileMenu variant="dock"`), which opens the account drawer.
- Center FAB: `flex h-11 w-11 -translate-y-3 items-center justify-center rounded-full bg-ink
  text-page shadow-[0_6px_20px_rgba(0,0,0,0.45)] active:scale-95 transition-transform`.

### PWA install prompt

`components/PwaInstallPrompt.tsx` (mounted in `app/layout.tsx:54`). Mobile-only, dismissible, and
persisted: it renders only when `useIsMobile()`, the page is **not** in `display-mode: standalone`
(or iOS `navigator.standalone`), and `localStorage["chrt-pwa-prompt"] !== "dismissed"`.

- Collapsed state is a slim full-bleed bar pinned under the safe-area top inset:
  `fixed inset-x-0 z-30 flex items-center gap-3 border-b border-hair-strong bg-panel px-4 py-3
  text-left sm:hidden`, mono eyebrow `Best as an app` over a `text-sm text-ink` line, with a
  `X`-glyph dismiss button on the right.
- Tapping it opens the standard `Drawer` (square panel, hairline header/footer). Header:
  `spec-label-strong` "Install" + `display-md` "Get chrt on your phone" + `text-dim` body. The
  warning block reuses the auth info-alert recipe (`border border-hair-strong px-4 py-3`) with a
  mono "Warning" label.
- Platform branch from `navigator.userAgent` (iPadOS-as-Mac included in the iOS branch):
  **iOS** → Safari → Share → Add to Home Screen (no programmatic prompt exists); **Android** →
  numbered steps plus a primary `Install app` button when a captured `beforeinstallprompt` event is
  available; **other** → generic browser-menu steps.
- Numbered steps use a `h-6 w-6 border border-hair` mono counter; footer is the standard
  `flex-row gap-2.5 border-t border-hair px-5 py-4` with `btn btn-primary min-h-12 flex-1`.

`public/sw.js` + `components/ServiceWorkerRegister.tsx` register a **pass-through** service worker
(no caching — chrt data is `force-dynamic`) solely to unlock Chromium's `beforeinstallprompt` for
the one-tap Android install. Registration is `production`-only so it never touches HMR. Do not add
a cache strategy there without revisiting data freshness.

### Table row

`components/TradeList.tsx:64-143`.

- Table: `hidden w-full table-fixed border-collapse text-sm sm:table`.
- Header row: `border-b border-hair`; `th` = `spec-label py-3 font-normal` + `text-left`/`text-right`.
- Body row: `cursor-pointer border-b border-hair transition-colors hover:bg-ink/5`.
- Cells: `py-3.5`; dates `font-mono text-xs text-dim`; symbol `font-heading font-bold
  tracking-tight`; direction `font-mono text-[11px] uppercase text-gain|text-loss`; numerics
  `.data text-right`; P&L `.data text-right font-semibold` + `text-gain|text-loss|text-be`.
- Mobile list: `divide-y divide-hair border-y border-hair sm:hidden`, each row is a `TradeTicket`
  (`px-1 py-4 … active:bg-ink/5`), wrapped in `SwipeRow` with a 128px action rail.

### Link

- Inline prose link: `text-ink underline underline-offset-4` (`app/login/page.tsx:68`).
- Nav / utility link: `font-mono text-[10px] uppercase tracking-[0.14em] text-dim transition-colors
  hover:text-ink`; "View all →" uses `text-[11px]`.
- Back link: `inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em]
  text-dim transition-colors hover:text-ink` with a `←` glyph.

### Toast (Sonner)

`components/ui/sonner.tsx` + `components/Toaster.tsx`. Themed through CSS variables:
`--normal-bg: var(--popover); --normal-text: var(--popover-foreground); --normal-border:
var(--border); --border-radius: var(--radius)`. Position `top-center`, offset clears the iOS
safe-area top inset. Wrap with the same variable mapping if you port toasts.

### Progress / Separator / Spinner (support)

- `Progress` (`components/ui/progress.tsx`): track `h-1 w-full rounded-full bg-muted`; indicator
  `h-full bg-primary transition-all`. Used once (`StatsBar.tsx:159`).
- `Separator` (`components/ui/separator.tsx`): `bg-border`, 1px.
- `Spinner` (`components/Spinner.tsx`): `rounded-full` rotating indicator.

---

## 4. Layout primitives (style only)

| Primitive | Recipe | Source |
| --- | --- | --- |
| Page shell | `<div className="min-h-dvh bg-page text-ink">` | `app/page.tsx:25`, `app/analytics/page.tsx:13` |
| Content column | `mx-auto max-w-5xl px-4 pb-6 sm:pb-8 xl:max-w-6xl 2xl:max-w-7xl` | same |
| Section gap | `mb-12` between major sections; `border-t border-hair pt-12` before a trailing list | `app/page.tsx:29,36` |
| Home grid | `mb-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]` | `app/page.tsx:29` |
| Header spacing | `mb-6 sm:mb-10` under the sticky header | `PageHeader.tsx:55` |
| Global body padding | `padding: 0 env(safe-area-inset-right) calc(3.75rem + env(safe-area-inset-bottom)) env(safe-area-inset-left)`; cleared at `sm` | `globals.css:141-154` |
| Mobile chrome | Bottom dock 60px tall + safe-area; hidden `sm`+; hidden entirely when an input is focused | `globals.css:542-546`, `BottomNav.tsx` |
| PWA install prompt | Mobile-only slim bar under the safe-area top inset + `Drawer` guide; kills itself when standalone or dismissed | `components/PwaInstallPrompt.tsx` |
| Auth shell | `flex min-h-screen flex-col justify-center bg-page px-5 py-10 text-ink` with `mx-auto w-full max-w-md`; wordmark `text-[22vw] leading-[0.85] sm:text-7xl` | `app/login/page.tsx:13-17` |
| Grain overlay | `.grain::after` fixed full-screen SVG noise, `opacity: var(--grain-opacity)`, `mix-blend-mode: overlay`, `z-60`, `pointer-events:none`; applied to `<body>` | `globals.css:528-537`, `layout.tsx:52` |
| Scrollbars | `.no-scrollbar` utility; global scrollbar hidden below `sm` | `globals.css:504-525` |

---

## 5. Do / don't

### Must stay identical

- **Type scale & faces**: Helvetica Neue system stack for sans/heading, Geist Mono for all labels,
  data and control text. Keep `.spec-label` at 10px / `0.16em` uppercase and `.data` tabular-nums.
- **Control height**: `min-height: 2.75rem` for `.btn`/`.field`; `min-h-12` (48px) for primary
  submits; never shrink tap targets below ~40px.
- **Zero radius** on rectangles (`--radius-*: 0rem`); `rounded-full` only for true circles.
- **Palette + semantics**: greyscale ramp + one signal red; P&L is `gain=ink`, `loss=signal`,
  `be=steel` — do **not** introduce green/red or a second accent.
- **Hairline borders over shadows**: `1px var(--hair)`, elevate with `bg-panel`, not elevation.
- **Uppercase mono micro-labels** with positive letter-spacing for every label/caption/button.
- **Both modes**: dark canonical, paper as the lightness flip; keep the `data-theme` + cookie boot
  so SSR and first paint agree.
- **Motion**: 150ms controls, custom cubic-béziers for sheets/header, `active:scale` press,
  reduced-motion guard.
- **Focus**: border/ring in `--ink`, never removed.

### Should NOT be copied

- Routes, layouts, nav IA, and page grids (`/`, `/trades`, `/analytics`, `/login`, `/signup`).
- Server actions, `lib/db`, Supabase clients, price polling, timezone/date logic, auth flow.
- Business copy and data model (`Trade`, symbols, P&L math, stats).
- The `.grain` layer if the target app can't afford a fixed full-screen blend layer, and the
  temporal-input (`datetime-local`) normalization unless targeting mobile Safari.
- The analytics chart internals (`EquityCurve`, `RDistribution`, `DailyPnlCalendar`) — copy their
  color usage (currentColor / `--dim` / `--hair-strong` / `text-signal`), not their SVG code.

---

## 6. Drop-in snippets

### 6.1 `:root` CSS variables

Paste into the target app's global stylesheet. Keep `[data-theme="paper"]` for the light flip.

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

### 6.2 Tailwind v4 `@theme` block (this repo uses `@theme inline`)

Append to the same stylesheet after the variable blocks. This is the exact mapping from
`app/globals.css:73-131`.

```css
@theme inline {
  --font-sans: "Helvetica Neue", Helvetica, Arial, system-ui, -apple-system,
    BlinkMacSystemFont, sans-serif;
  --font-heading: "Helvetica Neue", Helvetica, Arial, system-ui, -apple-system,
    BlinkMacSystemFont, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo,
    monospace;

  /* semantic colors */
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

  /* shadcn aliases */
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

  /* Hard edges everywhere by default */
  --radius-sm: 0rem;
  --radius-md: 0rem;
  --radius-lg: 0rem;
  --radius-xl: 0rem;
  --radius-2xl: 0rem;
  --radius-3xl: 0rem;
  --radius-4xl: 0rem;
}
```

> If the target app uses Tailwind **v3**, there is no `@theme`; move these into
> `theme.extend` instead: `colors.{page,panel,'panel-2',ink,dim,hair,'hair-strong',signal,steel,gain,loss,be}`,
> `fontFamily.{sans,heading,mono}`, and `borderRadius.{sm,md,lg,xl,2xl,3xl,4xl} = '0rem'`. Keep the
> CSS variables in `:root`/`[data-theme="paper"]` and point the config values at `var(--…)`.

### 6.3 `cn()` + Button + Input + Card (matching this repo)

Install: `npm i cn class-variance-authority @base-ui/react lucide-react` (and
`tailwindcss@^4 @tailwindcss/postcss`). `cn` is imported from the `"cn"` package exactly as this
repo does.

```ts
// lib/utils.ts  — re-export so app imports stay conventional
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

Paste the component classes from `app/globals.css` (`@layer components`: `.btn*`, `.field`,
`.field-select`, `.panel`, `.spec-label*`, `.stamp`, `.chip`, `.data`, `.display-*`, `.wordmark`,
`.reg-marks`) into the target global stylesheet so these component classes exist. That block plus
§6.1–6.2 is the complete visual system.
```
