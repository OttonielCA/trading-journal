# chrt — Product & Landing-Page Brief

This document is the single source of truth for building **chrt's landing page**: what the product
is, what it actually does, how it operates, and how to describe it without over-claiming. It is
verified against the code in this repository.

---

## How to use this document

- **Audience:** whoever writes or designs the landing page (human or AI).
- **Scope:** the one Next.js app in this repo. There is no monorepo, second app, worker, CLI, or
  extension.
- **"Shipped" vs "planned".** Everything is *shipped* unless explicitly labelled **PLANNED**. The
  only PLANNED feature is **billing/pricing** (§4). Never present a planned feature as live.
- **Copy depth.** This brief is strategy and structure, not finished copy. Headline *directions*
  are angles to write from, not approved slogans.
- **Truth rule.** When the marketing drive conflicts with what the code does, the code wins and the
  claim must change. The guardrails in §2.5 are binding.
- **Design.** Visual language, tokens, components, and motion live in `DESIGN_SYSTEM.md`. This brief
  tells you *what to say*; that document tells you *how it looks*.

---

## 1. Positioning

### 1.1 The core idea

**chrt is the journal you'll actually keep.** Most traders know they should journal and almost none
do, because logging is tedious. chrt is built for the opposite: you open it, log a trade in a few
fields, and the numbers you care about (P&L, win rate, R) appear on their own.

It is deliberately:
- **simple**, not pro-tooling;
- **habit-first** — built to be opened every day, not once a month;
- **mobile-first** — it installs like an app and works one-handed;
- **speed-obsessed** — what you pay for is *how little time logging takes*;
- **priced like a small consumer habit**, not an enterprise seat.

The friction-killers are **remembered context, presets, and computed metrics** — the app does the
remembering and the math so you don't have to.

### 1.2 One-liner

> **chrt** — the fastest way to log your trades, journal the decisions you make while they're live,
> and see the numbers you'd otherwise never keep.

### 1.3 Elevator pitch

Most traders know they *should* journal, and almost none do, because spreadsheets are tedious and
broker dashboards don't capture what was going through your head. chrt makes logging a trade take
seconds: it remembers your last context, autocompletes your symbols, auto-fills a TradingView chart
link, and computes P&L, pips and R for you. While a position is open you can log what you're doing —
moved the stop to breakeven, took a partial, how you're feeling — and each entry lands on a
timestamped timeline. Then it turns the habit into insight: win rate, expectancy, profit factor,
equity curve, drawdown, R-distribution, a daily P&L calendar, and a ten-way breakdown. No broker
connection, no spreadsheet, no setup. Just log the trade.

### 1.4 Target user

- **Primary:** a self-directed retail trader who trades FX, metals, oil, indices or crypto and wants
  a lightweight, honest record of their decisions. Swing and intraday.
- **Psychographic:** knows discipline matters, dislikes spreadsheets, values clean design, is
  phone-first, and is skeptical of bloated "all-in-one" trading platforms.
- **Secondary:** the recovering spreadsheet trader who wants structure without adopting a heavy
  analytics suite; and the disciplined trader who wants to journal *management* decisions, not just
  entry and exit.

### 1.5 Jobs to be done

1. "When I close or open a trade, I want to record it in under a minute so I actually keep the
   habit."
2. "When I'm managing a live position, I want to note what I did and why, so I can review my
   decisions — not just my outcomes."
3. "When I review my performance, I want my real numbers without building a spreadsheet."
4. "When I want to check on a trade, I want it on my phone, instantly, without a laptop."

### 1.6 Positioning statement

For **self-directed retail traders** who want to log trades consistently and understand their
decisions, **chrt** is a **minimal trade journal with a live management log** that makes logging
take seconds and turns it into clear performance numbers. Unlike spreadsheets, it captures the
qualitative context (setup, session, emotion, management). Unlike broker tools, it records *why*,
not just *what*. Unlike heavy pro journals, it is fast, mobile-first, and priced like a habit.

### 1.7 Differentiators

| Against | chrt's edge |
| --- | --- |
| Spreadsheets | Zero formula setup; remembered context; computed P&L/R; mobile. |
| Broker trade history | Captures setup, session, emotion, plan adherence and live management — not just fills. |
| Heavy pro journals (TradeZella, TraderSync, Tradervue) | No broker sync to configure, no steep feature wall; fast, opinionated, beautiful; a fraction of the price. |
| Desktop journals (Edgewonk) | Mobile-first and installable (PWA); cloud-synced account; no desktop-only workflow. |

**The differentiated feature to lead with:** the **live management journal** — an append-only,
timestamped log of what you did while the trade was open (stop moves, partials, emotions, notes).
Most tools record outcomes; chrt records decisions.

### 1.8 Voice and tone

**Hybrid:** a strong, punchy hero; calm, precise, restrained body copy.

- Hero: confident, concrete, plain-spoken. Short lines. No hype adjectives, no "revolutionary".
- Body: technical and factual, matching the product's spec-sheet design. State the mechanic, then
  the benefit.
- Never use exclamation marks, growth-hack filler, or false urgency.
- Numbers carry a sign and currency (`+$1,240.50`, `-0.50R`); absent values render `—`.
- Micro-labels are uppercase and tracked by design — the marketing site should echo the product's
  instrument-panel feel (see `DESIGN_SYSTEM.md`).

---

## 2. Audience and messaging

### 2.1 Pains, desires, triggers

| Pain | Desired outcome | Trigger to act |
| --- | --- | --- |
| Spreadsheets are tedious; logging lapses | A habit that takes seconds | Blowing up a streak / a bad week |
| Broker history shows *what*, not *why* | A record of decisions and emotions | Repeating a mistake ("revenge traded again") |
| Pro journals feel bloated and expensive | Something simple, fair-priced, mobile | Cancelling a $30–60/mo subscription |
| Not knowing real win rate / expectancy | Numbers without building a model | A drawdown that demands answers |

### 2.2 Benefit pillars (landing-page order)

1. **Log a trade in seconds** — speed and zero setup (the hero claim).
2. **Know your numbers automatically** — P&L, pips, risk, R, win rate, expectancy, profit
   factor — computed for you.
3. **Journal your decisions, not just your fills** — the live management log.
4. **See what actually works** — analytics: equity curve, drawdown, R-distribution, calendar,
   ten-way breakdown.
5. **Anywhere, one-handed** — installable PWA, mobile dock, dark/light/system.
6. **Yours and private** — per-account isolation; you own your data (see §2.5 caveats).

### 2.3 Capability → benefit → mechanic (for feature blocks)

| Capability | Benefit to state | Real mechanic (proof) |
| --- | --- | --- |
| Fast capture | "Log a trade before you forget it." | Required only symbol/direction/entry; everything else optional. |
| Remembered context | "It already knows your usual setup." | Last-used risk %, timeframe, session, setup, emotion, size persist in `localStorage`. |
| Symbol autocomplete | "Two keystrokes, not retyping." | Recent symbols offered (up to 5). |
| Auto chart link | "Your chart is already there." | A TradingView link is generated for the symbol when none is given. |
| Auto session | "Tagged without thinking." | Session derived from entry time when left blank. |
| Computed metrics | "No formulas." | P&L, pips, risk, R:R and R-multiple computed server-side from your inputs. |
| Live management log | "Remember why you moved your stop." | Append-only timestamped events: notes, SL→BE, stop/target moves, partials, emotion. |
| One-tap breakeven | "Move to BE in one tap." | A single action logs `sl_moved` at entry price. |
| R-preset stops/targets | "Set the stop at +1R instantly." | Preset chips compute `entry ± R × distance`. |
| Partial presets | "Close ½ fast." | ¼ / ½ / ¾ chips compute the size from current lots. |
| Analytics | "Your real edge, shown." | 10 KPIs, equity/drawdown, R-distribution, discipline, calendar, breakdown. |
| Mobile/PWA | "Install it like an app." | Manifest + service worker enable Add to Home Screen. |

### 2.4 Objection handling

| Objection | Honest response angle |
| --- | --- |
| "Does it sync with my broker?" | No — you enter trades by hand, on purpose. That's why logging takes seconds and why it captures *why* you traded, which a broker feed never can. |
| "Is there live pricing?" | No. You enter the exit price when you close. No market-data dependency, no wrong quotes. |
| "Is my data private?" | Each account sees only its own trades; the database is locked down so only the app's server can read it. |
| "Do I need to set anything up?" | No import, no broker connection, no spreadsheet. Create an account and log. |
| "Why not a free spreadsheet?" | A spreadsheet doesn't remember your context, autocomplete symbols, compute R, or journal your management decisions — and you won't open it on your phone. |
| "Will I lose my data if I stop paying?" | **PLANNED** — a paid product implies data export and a clear retention policy. Do not promise specifics until billing ships. |

### 2.5 Claims guardrails (binding)

Do **not** claim, imply, or show any of the following — none are implemented:

- **No AI / no automated insights / no "learns your patterns."**
- **No broker or exchange sync, no auto-import, no CSV import.** Trades are entered manually.
- **No live market data, quotes, or streaming.** There is no price feed.
- **No trade execution** and no broker connection of any kind.
- **No trade replay, backtesting, or simulators.**
- **No prop-firm tools, challenge tracking, or payout dashboards.**
- **No real-time anything.** Stats recalculate on navigation/refresh; nothing is streamed.
- **No teams, sharing, mentors, or social features.** Each journal is single-user.
- **No billing yet.** Do not advertise a live price until checkout exists (**PLANNED**).
- **No import/export yet** (the old one-time SQLite migration script has been removed).
- **No native iOS/Android app.** It is an installable PWA (web).
- **No password reset inside the app** (managed externally).
- **No automated tests or CI** — irrelevant to copy, but do not claim enterprise-grade assurance.
- The word **"real-time"** must not appear in relation to stats or prices.

---

## 3. Product truth — what it does and how it operates

This is the detail a landing page needs to be accurate: the user-facing behaviours, inputs, outputs,
and edge cases.

### 3.1 Capture — logging a trade

**What the user does.** Opens `/` (home) and sees the log form as the first thing on the page — the
journal *is* the form. On mobile, the center **+** in the bottom dock opens a **Quick Log** drawer
with the same fields.

**Required fields:** symbol, direction (`long`/`short`), entry price. **Everything else is
optional** — exit price, size, times, stop/target, risk %, timeframe, session, setup, emotion,
plan-followed, chart URL, tags, notes.

**How it operates (mechanics worth describing):**

- **Remembered context.** The form restores the last-used symbol, risk %, timeframe, session,
  setup, emotion and lot size from `localStorage`, so repeat logging is mostly confirm-and-save.
- **Autocomplete.** Recent symbols (up to 5) are offered.
- **Presets.** Lot-size presets `0.01, 0.1, 1.0, 5.0, 10`; timeframe presets `M5, M15, M30, H1, H4,
  D1`; session presets `Asian, London, New York, Overlap`; setup presets `Breakout, Pullback,
  Reversal, Continuation, Range`; emotion presets `Calm, Confident, Anxious, Fearful, FOMO,
  Revenge`.
- **Auto chart link.** If no chart URL is given, one is generated for the symbol.
- **Auto session.** If session is left blank, it is derived from the entry hour (UTC).
- **Computed metrics.** P&L, pips, risk amount, risk:reward and R-multiple are computed
  server-side from the submitted fields — the user never does math.
- **Time handling.** Timestamps are computed in the browser as Unix seconds (the only place the
  user's timezone is known) so the server never guesses a zone.
- **Feedback.** A toast confirms the save; the trade appears in Recent Trades and counts into stats.

**Edge cases.** An open position (no exit price) saves without P&L and appears under Open Positions.
P&L requires both an exit price and a lot size. Tags are a comma-separated string, split on display.

### 3.2 Open positions

**What the user sees.** A panel listing every trade with no exit price: symbol, direction, `Open`
stamp, entry, size, risk (amount and/or %), the **current stop** (marked "live" if it was moved),
**time in trade** (ticking), and an "N updates" badge counting management events.

**What the user can do.** Tap **Manage** to log a management event (§3.3), or **Close Position** and
enter an exit price by hand. Closing stamps the exit time, recomputes P&L/pips/R and appends a
`closed` event, so the position leaves the panel.

**Important honesty.** There is **no live-price integration**. The exit price is always entered by
hand; the app deliberately does not fetch quotes.

### 3.3 Live management journal (the signature feature)

**What the user does.** While a position is open (from Open Positions or the trade's detail page),
they open the management composer and log what they did. A friendly note box sits on top; below it,
plain-language action rows:

| Action | Labels seen | Behavior |
| --- | --- | --- |
| Move stop to breakeven | "Move stop to breakeven" | One tap; logs `sl_moved` at entry price. Disabled once already at BE. |
| Move stop | "Move stop" | Price input + chips (`Breakeven`, `+0.5R`, `+1R`) + optional reason. |
| Move target | "Move target" | Price input + chips (`Entry`, `2R`) + optional reason. |
| Take partial profits | "Take partial profits" | Size input + `¼ / ½ / ¾` preset chips + optional exit price + reason. |
| Emotion | "How am I feeling?" | One-tap emotion tags. |
| Note | "What's happening with this trade?" | Free text; Enter to save. |

**How it operates.**

- Every log is an **append-only event** with a timestamp, so the trade's history is complete.
- `opened` and `closed` events are written automatically — a timeline exists with zero extra input.
- **Entry values never change.** Moving a stop updates *display mirrors* only
  (`current_stop_price`, `current_take_profit_price`, `current_lot_size`, `last_managed_at`);
  `stop_loss_price`, `take_profit_price` and `lot_size` stay immutable so R math is stable.
- Every log can be **undone** immediately from the confirmation toast; removing an event recomputes
  the mirrors from what remains.
- Events appear on a **vertical timeline** on the trade detail page, with a compact stamp per kind
  (`OPEN`, `NOTE`, `SL`, `TP`, `PART`, `EMO`, `THESIS`, `CLOSE`) and any price/size detail.
- For analytics, each closed trade collapses to one **management style** with precedence
  `partial > trailed > moved_be > none`.

**Why it matters (the message):** most journals record outcomes; chrt records **decisions**. This is
the feature to differentiate on.

### 3.4 Analytics

**What the user gets.** A dashboard at `/analytics`, over a selected range
(`1D, 7D, 30D, 90D, YTD, ALL`):

- **KPI strip:** net P&L, expectancy, profit factor, win rate, average R, best/worst.
- **Equity curve** with peak and max drawdown.
- **R-multiple distribution** histogram, binned adaptively.
- **Discipline & timing:** % of trades with a stop, % with a risk %, plan-followed %, win/loss
  streaks, average hold time (and win vs loss hold time).
- **Management stats:** % of trades managed, % moved to breakeven, % partialled, average events.
- **Daily P&L calendar** with per-day aggregates.
- **Breakdown table** grouped by any of **ten** dimensions: symbol, setup, session, timeframe,
  emotion, plan, management, direction, weekday, hour.

**How it operates.** All metrics are computed **in the browser** from up to 5,000 closed trades —
there is no server-side aggregation and no streaming. Daily and hourly buckets use the **viewer's
IANA timezone**, so the calendar reflects local time. The dashboard waits for a client mount signal
before rendering to avoid hydration mismatches.

**Date handling for time ranges.** `1D` means "since local midnight" and `YTD` means "since Jan 1
local"; other ranges roll back N days from now.

### 3.5 Trade review (detail page)

**What the user sees** at `/trades/[id]`:

- **Result banner:** symbol, outcome stamp (win / break even / loss / open), and four cells — P&L,
  R-multiple, pips, side.
- **Trade Details** panel: entry, exit, size, entry time, exit time.
- **Risk Management** panel (when risk was recorded): stop loss, current stop (if moved), take
  profit, risk %, risk amount, risk:reward.
- **Context** stamps: timeframe, session, setup, emotion, plan followed/broken.
- **Management** panel: the full event timeline plus the composer to add more.
- **Journal** panel: tags and notes.
- **Chart** panel: a TradingView preview (snapshot image, embed, or an outbound link, depending on
  what URL was saved).
- **Edit Trade** and **Delete Trade** actions.

The user can browse recent trades on the home page and the full history (up to 100) at `/trades`,
which also shows a horizontal stats bar. Trades are numbered within the journal by entry time.

### 3.6 Daily use, appearance, and privacy

- **Installable.** A PWA manifest plus a pass-through service worker enable Add to Home Screen; the
  service worker does not cache data (the app is always fresh).
- **Mobile-first shell.** A bottom dock with a center **+** FAB; forms open as bottom-sheet drawers
  on mobile and dialogs on desktop. The dock hides while an input is focused so the keyboard never
  covers it.
- **Themes.** Dark (canonical), light ("paper"), and system — remembered across visits and applied
  before first paint.
- **Account panel.** A profile menu shows the signed-in email and signs out. There is no settings
  page.
- **Privacy.** Every trade row is scoped to its owner; each read/write filters by the session user.
  The database has row-level security enabled with no public policies, so only the app's server can
  read or write — the client can't reach the data directly.
- **Auth.** Email + password signup (minimum 8 characters, confirmation must match). Signup sends a
  confirmation email; the link returns the user to the app and signs them in. Unauthenticated
  visitors are redirected to `/login`; signed-in users are bounced away from `/login` and `/signup`.

### 3.7 Supported markets

The P&L math has built-in contract sizes for common instruments, with heuristics for unknown or
broker-suffixed symbols:

| Instrument | Contract size (units / 1.0 lot) |
| --- | --- |
| XAUUSD (gold) | 100 |
| XAGUSD (silver) | 5000 |
| FX majors (EURUSD, GBPUSD, USDJPY, …) | 100,000 |
| USOIL (and WTI/Brent) | 1000 |
| BTCUSD / ETHUSD | 1 |
| Unknown / other | 100,000 (default) |

Broker suffixes (`.a`, `-ecn`, etc.) are stripped automatically, and chart links are mapped to a
TradingView-resolvable symbol (crypto → Binance, metals/FX → OANDA).

### 3.8 What it explicitly does NOT do

Carry this honesty into "what chrt isn't" copy and the FAQ:

- No billing yet (**PLANNED**), no roles/admin, no teams/sharing.
- No broker sync, no order execution, no live market data, no streaming.
- No AI, no trade replay, no backtesting, no prop-firm tools.
- No server-side analytics (all client-side).
- No in-app import/export (the one-time SQLite migration script has been removed).
- No settings/profile page beyond the account menu; no in-app password reset.
- No automated tests or CI in the repository.
- Not a native app — it is an installable web app (PWA).

### 3.9 How the numbers are defined (for accurate copy)

- **Outcome:** derived, never stored. `open` when there is no P&L; otherwise `win` if R ≥ 0.5,
  `break_even` if 0 ≤ R < 0.5, `loss` if R < 0.
- **R-multiple:** classic R, `P&L ÷ risk amount`. Losing the full stop is always `-1R`
  regardless of the declared `risk %` (a $1000 stop risk losing $400 reads `-0.40R`). R is blank
  unless a stop-loss and lot size were recorded.
- **Pips:** raw price distance in the trade's direction.
- **Profit factor:** gross profit ÷ gross loss (blank when there are no losses).
- **Expectancy:** net P&L ÷ number of closed trades.

---

## 4. Pricing and plans — **PLANNED**

> Billing is **not implemented**. This section defines the strategy so the landing page and product
> can be built toward it. Do not publish a live price or checkout until it ships.
>
> **Beta note (current behavior):** no caps are enforced yet. Every account — beta testers included —
> can log unlimited trades and scroll through its full history. The Free limits below describe the
> intended paid model, to be enforced when billing ships.

### 4.1 Model

Free + single Pro plan. No lifetime tier.

| Plan | Price | What it includes |
| --- | --- | --- |
| **Free** | $0 | Up to **20 trades total** and the **latest 20** in the trade history, fast capture, open positions, planned setups, and basic stats (net P&L, win rate). No card required. |
| **Pro** | **$5.99 / month** or **$49.99 / year** (~30% off) | Unlimited trades, the **full scrollable trade history (20 / 50 / 100 / all)**, the full analytics suite, the live management journal, trade detail, and TradingView charts. |

### 4.2 Gating map

| Capability | Free | Pro |
| --- | --- | --- |
| Trade logging | Up to 20 trades total | Unlimited |
| Trade history | Latest 20 trades | Full history — scroll back through everything, 20 / 50 / 100 / all |
| Open positions + manual close | Yes | Yes |
| Planned setups + no-entry archive | Yes | Yes |
| Basic stats (net P&L, win rate) | Yes | Yes |
| Live management journal (events, SL→BE, partials) | — | Yes |
| Full analytics (equity/drawdown, R-distribution, calendar, breakdowns, discipline/management) | — | Yes |
| Trade detail page + TradingView chart | — | Yes |
| PWA install, themes | Yes | Yes |

### 4.3 Rationale

- The category's value band is **$15–30/month** (Tradervue $29.95, TradeZella $35, TradesViz $24.99,
  TraderNest $19.95, PIP Tracer $24). chrt lacks broker auto-sync, AI and replay, so it should not
  sit there.
- The intended model is **consumer habit-app economics**: a low monthly price and a much cheaper
  annual, converting on *speed and simplicity*, not feature volume.
- **$5.99/mo** and **$49.99/yr** deliberately undercut every serious competitor while staying
  sustainable for a lean product.
- **Free = 20 trades total** (and only the latest 20 visible in history) acts as a hands-on trial:
  enough to feel the speed and build the habit, capped so the paid layer is the natural next step.
  Unlocking and scrolling the full journal is a core Pro reason to convert.
- No lifetime tier keeps the model recurring and simple; it can be added later if the audience
  demands it.

### 4.4 Prerequisites before charging (none are built)

Treat these as required work, not marketing items:

1. **Payments & subscriptions** (e.g. Stripe): checkout, monthly/annual plans, trials if any.
2. **Customer portal:** view plan, update card, cancel — self-serve.
3. **Refund policy** and clear terms; align with app-store-style expectations.
4. **Server-side plan gating:** enforce the trade cap, the history cap, and Pro features on the
   server, not just the UI.
5. **Data export** and a clear data-retention policy (a paying user expects to own their data).
6. **Terms of Service and Privacy Policy** pages.
7. **Tax/VAT handling** for the regions you sell into.
8. **Unaffected accuracy:** the 20-trade free cap must not corrupt stats or R math at the boundary.

### 4.5 Pricing-page copy notes

- Lead with the **annual value** (the "two months free" framing) and show monthly for flexibility.
- Keep the free tier honest: "20 trades, no card."
- No fake countdowns or "only today" urgency.
- Until billing ships, either omit the price or label it clearly as coming soon.

---

## 5. Landing-page blueprint

**Primary conversion:** "Start free" → `/signup`. **Secondary:** "Sign in" → `/login`.
**Funnel:** cold trader → understands the speed/habit promise → sees the management-journal and
analytics proof → trusts the simplicity and privacy → starts free → hits the cap → upgrades to Pro.

Each section below lists its **purpose**, the **content it needs**, and a **headline direction**
(an angle, not final copy).

### 5.1 Navigation

- **Purpose:** orientation and the primary CTA.
- **Content:** the `[chrt]` wordmark; 3–4 anchor links (Features, Analytics, Pricing, FAQ); a
  sign-in text link; a primary "Start free" button.
- **Direction:** minimal, one row, no mega-menu. Mirror the product's header.

### 5.2 Hero

- **Purpose:** land the speed/habit promise in one glance.
- **Content:** headline, one-line subhead, primary CTA ("Start free"), secondary text link
  ("See how it works"), and a hero visual — a phone/browser shot of the log form with the numbers
  filling themselves in.
- **Directions to explore:** "Log a trade in seconds", "The journal you'll actually keep", "Your
  trading journal, in seconds".
- **Must communicate:** no setup, no broker connection, mobile, instant numbers.

### 5.3 Problem / agitation

- **Purpose:** make the status quo feel painful.
- **Content:** 3 short points — spreadsheets are tedious and get abandoned; broker history says
  *what* but not *why*; pro journals are bloated and expensive.
- **Direction:** calm, factual, no fear-mongering.

### 5.4 How it works (3 steps)

- **Purpose:** show the loop is trivial.
- **Content:** Step 1 — log the trade (a few fields, context remembered); Step 2 — manage it live
  (note stop moves, partials, emotion); Step 3 — review the numbers (auto-computed stats and
  analytics).
- **Direction:** numbered, spec-sheet style, short verbs.

### 5.5 Feature blocks

One block per benefit pillar (§2.2), each with an icon/visual, a short heading, and 1–2 sentences
using the mechanic in §2.3. Blocks: **speed of capture**, **computed numbers**, **live management
journal**, **analytics**, **mobile/PWA**, **privacy**.

### 5.6 Analytics showcase

- **Purpose:** prove depth without intimidating.
- **Content:** one strong visual (equity curve + KPI strip + calendar) with a short caption listing
  what's included: KPIs, equity/drawdown, R-distribution, discipline, calendar, ten-way breakdown.
- **Direction:** "See what actually works." Show, don't enumerate.

### 5.7 Management-journal showcase (differentiator)

- **Purpose:** make the unique feature unmissable.
- **Content:** a mock of the timeline with stamps (`SL`, `PART`, `EMO`, `CLOSE`) and a note, plus a
  short explanation that entry values never change.
- **Direction:** "Record the decision, not just the outcome."

### 5.8 Mobile / PWA

- **Purpose:** reinforce phone-first daily habit.
- **Content:** device mock, "install it like an app", one-handed logging, works offline-shell.
- **Direction:** "Built for your phone."

### 5.9 Privacy

- **Purpose:** remove a real objection.
- **Content:** per-account isolation; locked-down database; no broker credentials ever needed.
- **Direction:** plain and short. Do not over-promise beyond §3.6.

### 5.10 Comparison

- **Purpose:** help the visitor place chrt.
- **Content:** a small table vs **Spreadsheet**, **Broker history**, **Pro journals** across:
  setup time, mobile, captured context, management log, price.
- **Direction:** honest — acknowledge what chrt doesn't do (no broker sync) as a deliberate choice.

### 5.11 Pricing

- **Purpose:** convert.
- **Content:** Free vs Pro (§4.1–4.2), annual-first framing, "20 trades, no card" free tier, FAQ
  link for refunds/cancel.
- **Direction:** one plan, no tiers-of-tiers.

### 5.12 FAQ

**Purpose:** answer objections inline. Each answer is drawn from §2.4 and §3.
Suggested questions: Does it connect to my broker? Is there live pricing? How long does logging
take? Is my data private? Do I need to set anything up? What happens after 20 trades? Can I cancel?
Is there a mobile app? Can I export my data? (Answer honestly per §2.5 and §4.4.)

### 5.13 Final CTA

- **Purpose:** one last clear ask.
- **Content:** short restatement of the promise + "Start free" → `/signup`.
- **Direction:** quiet confidence, not hype.

### 5.14 Footer

- **Purpose:** trust and navigation.
- **Content:** wordmark, minimal links (Features, Pricing, FAQ), **Terms** and **Privacy** (required
  once billing ships), and a support contact.
- **Direction:** single hairline-ruled row, matching the product's footer/hairline language.

### 5.15 Visual direction

The landing page must reuse `DESIGN_SYSTEM.md` — greyscale tokens, hairlines over shadows, zero
radius, uppercase micro-labels, one signal red, dark/paper modes. The marketing site should look like a
natural extension of the product, not a separate brand.

---

## 6. Proof and assets

### 6.1 Usable proof

- **Product facts** (§3) — mechanics are the proof: remembered context, auto chart links, computed
  R, the event log, ten-way breakdown, timezone-aware calendar.
- **Design craft** — the spec-sheet UI itself is a selling point; screenshots are the strongest
  asset.
- **Independence** — no broker connection, no credentials, no market-data dependency.

### 6.2 Available assets in the repo

| Asset | Location | Use |
| --- | --- | --- |
| Brand mark / maskable icon (light lockup) | `public/brand/chrt-mark.svg`, `chrt-maskable.svg` | Logo, favicons |
| App icons | `public/icon-192.png`, `icon-512.png`, `icon-512-maskable.png`, `app/icon.svg`, `app/apple-icon.png` | PWA/social |
| Design moodboard | `img/image.png`, `img/image copy*.png` | Internal reference only — these are brand/typography references ("SOURCE" identity; Helvetica Neue "Minimal" specimen showing the `#2E2E2E` and `#E8E8E8` palette). **Not product screenshots.** |

> Fresh, high-resolution **product screenshots** (home log form, open positions with a live
> timeline, analytics dashboard, trade detail) still need to be captured for the landing page.

### 6.3 What is absent (and must not be faked)

- No testimonials, reviews, ratings, logos, press, or user counts.
- No usage/performance statistics.
- No free-trial language until billing ships.
- No screenshots of features that don't exist.

Build proof from the product and its design; never fabricate social proof.

---

## 7. Technical reference (corrected)

For engineers and anyone needing ground truth. Corrected against the current working tree.

### 7.1 Stack

| Item | Value |
| --- | --- |
| Framework | Next.js 16 (App Router; Next 16 `proxy` instead of middleware) |
| Language | TypeScript |
| UI | React 19, Tailwind CSS v4 (CSS-first), shadcn base-nova primitives, `@base-ui/react`, `lucide-react`, `sonner` |
| Data | Supabase Auth + Postgres (via the `postgres` driver, `POSTGRES_URL`) |
| Charts | hand-drawn SVG; TradingView for embedded/snapshot charts |

### 7.2 Domain model

```
auth.users (Supabase)  1 ──<  public.trades  1 ──<  public.trade_events
```

- **User** — a Supabase Auth account. Not stored in an app-owned table; referenced by
  `trades.user_id` with `ON DELETE CASCADE`.
- **Trade** — one journal entry. Key fields: `id`, `user_id`, `symbol`, `direction`
  (`long|short`), `entry_price`, `exit_price` (null = open), `lot_size`, `position_size` (legacy,
  not surfaced), `stop_loss_price`, `take_profit_price`, `risk_percent`, `risk_amount`,
  `risk_reward_ratio`, `entry_time`/`exit_time` (Unix **seconds**), `pnl`, `pips`, `r_multiple`,
  `timeframe`, `session`, `setup_type`, `emotional_state`, `followed_plan` (0/1), `chart_url`,
  `tags`, `notes`, `created_at`; plus display mirrors `current_stop_price`,
  `current_take_profit_price`, `current_lot_size`, `last_managed_at`.
- **TradeEvent** — one row in an append-only management log: `id`, `trade_id`, `user_id`, `kind`,
  `body`, `price`, `from_price`, `size`, `created_at` (Unix seconds). `kind ∈ {opened, note,
  sl_moved, tp_moved, partial, size_changed, emotion, thesis, closed}`.

**Authorization.** Every query filters by `user_id`. The server connects as the Postgres role and
bypasses RLS, so `user_id` scoping *is* the authorization boundary. RLS is enabled with no policies
on both tables, blocking the public Data API.

### 7.3 Derived rules

- **Outcome** — `win | break_even | loss | open`; `open` when `pnl` is null; closed uses R ≥ 0.5 →
  win, `0 ≤ R < 0.5` → break-even, `R < 0` → loss (P&L sign fallback when R is absent). Threshold
  constant `WIN_THRESHOLD_R = 0.5`.
- **R-multiple** — classic R, `pnl ÷ risk_amount`. Null unless a stop and lot size exist.
  `risk_percent` is display-only and does not scale R.
- **Contract size** — hard-coded table plus heuristics (see §3.7).
- **Auto session** — derived from the UTC hour as `Asia` / `London` / `New York` / `Sydney` when
  blank. *Known mismatch:* these labels overlap only partly with the form's presets
  (`Asian`, `Overlap`).
- **Analytics dimensions** — 10: `symbol, setup_type, session, timeframe, emotional_state,
  followed_plan, management, direction, weekday, hour`. Ranges: `1D, 7D, 30D, 90D, YTD, ALL`.
- **Management style** — collapses events to `partial > trailed > moved_be > none`.

### 7.4 Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | authenticated | Home: log form, 30-day stats, open positions, recent trades |
| `/history` | authenticated | Trades / Recall tabs: full trade history + horizontal stats bar, and the recall history |
| `/history/[id]` | authenticated | Trade detail (banner, risk, context, timeline, journal, chart) |
| `/history/[id]/edit` | authenticated | Edit trade |
| `/analytics` | authenticated | Analytics dashboard |
| `/login`, `/signup` | public | Auth |
| `/auth/callback` | public | Email-confirmation code exchange (route handler) |
| `/manifest.webmanifest`, icons | public | PWA metadata |

Route files live in route groups: `app/(app)/…` (authenticated) and `app/(auth)/…` (public), so the
auth pages never download the app shell.

### 7.5 Integrations

| System | Used for | Location |
| --- | --- | --- |
| Supabase Auth (`@supabase/ssr`) | Sign-in, signup, email confirmation, session cookie refresh, auth gate | `lib/supabase/*`, `app/(auth)/login/actions.ts`, `app/auth/callback/route.ts`, `proxy.ts` |
| Supabase Postgres (`postgres`) | All persistence | `lib/db.ts`, `scripts/supabase-schema.sql` |
| TradingView | Auto chart links, snapshot images, embeds | `lib/calc.ts`, `lib/tradingview.ts`, `components/ChartPreview.tsx` |
| Google Fonts (`next/font`) | Inter (display, UI, body, labels and data) | `app/layout.tsx` |

Env vars: `POSTGRES_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
No Stripe, Resend, OpenAI, S3, Sentry, PostHog, Binance, or Yahoo integrations exist.

### 7.6 Key files

| Concern | File(s) |
| --- | --- |
| Tokens, component classes, motion | `app/globals.css` |
| Root layout, boot script, fonts | `app/layout.tsx` |
| Theme logic | `lib/theme.ts` |
| Metrics math | `lib/calc.ts` |
| Analytics | `lib/analytics.ts` |
| Events metadata | `lib/events.ts` |
| Data access + types | `lib/db.ts` |
| Server actions | `app/actions.ts`, `app/(auth)/login/actions.ts` |
| Auth gate | `proxy.ts` |
| Capture form / quick log | `components/TradeForm.tsx`, `components/QuickLogDrawer.tsx` |
| Open positions / management | `components/OpenPositions.tsx`, `components/ManagePosition.tsx`, `components/TradeEventComposer.tsx`, `components/TradeEventTimeline.tsx`, `components/TimeInTrade.tsx` |
| Analytics UI | `components/analytics/*` |
| Shell | `app/(app)/layout.tsx`, `components/PageHeader.tsx`, `components/BottomNav.tsx` |
| Schema | `scripts/supabase-schema.sql`, `scripts/migrations/*` |

### 7.7 Corrections and known mismatches

- **Deleted:** `app/api/price/route.ts`, `lib/prices.ts`, and `scripts/migrate-trades.mjs` (and the
  `npm run migrate:supabase` script) — there is no live pricing or in-app import. Any copy or README
  referencing them is stale.
- **README** calls the stats "real-time"; they are computed on navigation/refresh, not streamed.
- `closeTrade`'s docstring still says the exit price is "pre-filled from the live price API" — the
  live API no longer exists and the price is entered by hand.
- `lib/calc.ts`'s header comment mentions an "ingestion API" that does not exist.
- A **profile menu** (email + sign out) now exists via `components/ProfileMenu.tsx` /
  `ProfileMenuPanel.tsx`, though there is still no settings page.
- Analytics reads a projected column set (`getAnalyticsTrades`) plus `getManagementTrades`, not the
  older `getClosedTrades`.

---

## 8. Glossary

- **Trade** — one journal entry: symbol, direction, entry, and optionally exit, size, risk, context.
- **Open position** — a trade with no exit price/P&L.
- **Close position** — entering an exit price, which stamps the time and computes the result.
- **Management event** — a timestamped row in a trade's event log (note, stop/target move, partial,
  emotion). Recording one updates display mirrors only, never entry values.
- **Outcome** — `win | break_even | loss | open`; win at R ≥ 0.5.
- **R-multiple** — profit ÷ money risked (classic R; full stop = -1R); blank without a stop
  and lot size.
- **Risk %** — the % of account the trader intended to risk; stored and displayed but does not
  scale R-multiple.
- **P&L** — realized profit/loss in the journal's single currency.
- **Pips** — signed raw price distance moved.
- **Lot / contract size** — position size in standard lots and the units-per-lot multiplier.
- **Session** — the trading session (e.g. London, New York); tagged or auto-derived from UTC.
- **Setup** — the trade pattern (Breakout, Pullback, …).
- **Emotion** — the trader's state at entry (Calm, FOMO, Revenge, …).
- **Followed plan** — whether the trade obeyed the trading plan.
- **Management style** — a closed trade collapsed to `none | moved_be | trailed | partial`.
- **Breakdown** — the analytics table grouped by one of **ten** dimensions.
- **Spec sheet** — chrt's monochrome, hairline-ruled visual language.

---

## 9. Handoff blurbs

### 9.1 Marketing blurb (use as the seed for hero/body copy)

> **chrt is the fastest way to journal your trades.** Open it, log a trade in seconds, and move on — it
> remembers your context, pulls up your symbols, generates your chart link, and computes P&L, pips
> and R for you. While a position is live, log what you actually did — moved your stop to breakeven,
> took a partial, how you felt — and every entry lands on a timestamped timeline. Then see your real
> numbers: win rate, expectancy, profit factor, equity curve, drawdown, R-distribution, a daily P&L
> calendar, and a ten-way breakdown. No spreadsheets, no broker setup, no formulas. Just your
> journal, on your phone. _(Billing: PLANNED — free up to 20 trades, then $5.99/month or $49.99/year.)_

### 9.2 Technical blurb (for engineers and AI agents)

> **chrt** is a private, single-user trade journal built as one Next.js 16 App Router app. A user
> signs up with email/password (Supabase Auth + email confirmation), then logs trades by hand
> (required: symbol, direction, entry; everything else optional). Metrics — P&L, pips, risk, risk:
> reward, R-multiple — are computed server-side from the submitted fields; timestamps cross the wire
> as browser-computed Unix seconds. Open positions are closed manually with a hand-entered exit
> price (there is **no** live market data). While a position is open, the user logs management
> events (notes, SL→BE, stop/target moves, partials, emotion) into an append-only `trade_events` log
> with auto `opened`/`closed` rows; entry values are immutable and display mirrors are recomputed
> from the log. `/analytics` computes 10 KPIs, equity curve/drawdown, R-distribution, discipline and
> management stats, a daily calendar and a 10-way breakdown entirely client-side (≤5000 trades) in
> the viewer's timezone. Integrations are Supabase (Auth + Postgres), TradingView and Google Fonts.
> Billing is **not** implemented. Do not assume broker sync, auto-import, live pricing, streaming,
> AI, replay, backtesting, exports, in-app password reset, teams, or tests.
