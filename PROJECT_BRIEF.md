# chrt — Project Brief

Scope note: this brief describes the single Next.js application in this repository (`chrt`,
`package.json:2`). There is no monorepo, second app, worker, CLI product, or extension. When the
code and the README disagree, this brief follows the code and calls out the mismatch.

## 1. One-liner

**chrt** is a private, single-user trading journal for a discretionary retail trader to log trades
fast, track open positions, and review performance analytics — their own trades only, behind a
login.

## 2. Product summary

- **Problem it solves.** Discretionary traders need a low-friction record of every trade (fills,
  risk, context, emotions, outcome) so they can compute win rate, expectancy and R-multiples and
  spot which symbols/setups/sessions/emotions make or lose money. Spreadsheet and broker-history
  approaches are slow to log and don't capture the qualitative context.
- **Primary user.** One self-directed trader managing their own journal. There is exactly one role:
  an authenticated Supabase user. No admins, no sub-users, no sharing.
- **Data isolation.** Every `trades` row is scoped to a `user_id`; every read/write filters by the
  session user (`lib/db.ts`, `app/actions.ts`). The app connects as the Postgres role and bypasses
  RLS, so `user_id` scoping *is* the authorization boundary (`lib/db.ts:4-12`,
  `scripts/supabase-schema.sql:41-44`).
- **Current stage.** Working, deployed-capable MVP / single-tenant-per-account personal tool.
  Evidence: Supabase setup + migration guide (`SUPABASE_SETUP.md`), a Vercel deploy section, a PWA
  manifest (`app/manifest.ts`), and request-origin handling for `x-forwarded-*` (`lib/origin.ts`).
  There is no billing, no test suite, and no automated CI in the repo.

## 3. Domain model

One real persisted entity plus implicit auth users.

```
auth.users (Supabase)  1 ──── *  public.trades
```

- **User** — a Supabase Auth account. Created via self-serve signup or manually in the dashboard.
  Not stored in an app-owned table; referenced by `trades.user_id UUID REFERENCES auth.users(id)
  ON DELETE CASCADE` (`scripts/supabase-schema.sql:6`).
- **Trade** — one journal entry (`lib/db.ts:31-59`, schema `scripts/supabase-schema.sql:4-32`).

| Field | Type | Notes |
| --- | --- | --- |
| `id` | integer identity | Primary key |
| `user_id` | uuid | Owner; every query filters on it |
| `symbol` | text | Normalized uppercase, broker suffixes stripped (`lib/calc.ts:22-26`) |
| `direction` | text | Enum `'long' \| 'short'` (DB CHECK + TS union) |
| `entry_price` | double | Required, > 0 |
| `exit_price` | double | Null while the trade is **open** |
| `lot_size` | double | Standard lots; drives P&L via contract size |
| `position_size` | double | Legacy/alternate size field; not surfaced in the form |
| `stop_loss_price` / `take_profit_price` | double | Optional risk params |
| `risk_percent` | double | % of account risked; also defines the R unit |
| `risk_amount` | double | Derived money at risk |
| `risk_reward_ratio` | double | Derived from stop/target |
| `entry_time` / `exit_time` | double | Unix **seconds**, not a timestamp type |
| `pnl` | double | Derived; `null` = still open |
| `pips` | double | Derived price-distance (raw `exit-entry × direction`) |
| `r_multiple` | double | Derived |
| `timeframe` | text | Free text; form presets `M5,M15,M30,H1,H4,D1` |
| `session` | text | Free text; form presets `Asian,London,New York,Overlap` |
| `setup_type` | text | Free text; form presets `Breakout,Pullback,Reversal,Continuation,Range` |
| `emotional_state` | text | Free text; form presets `Calm,Confident,Anxious,Fearful,FOMO,Revenge` |
| `followed_plan` | smallint | `0`/`1`; defaults 1 |
| `chart_url` | text | Auto-filled TradingView link when omitted |
| `tags` | text | Comma-separated string, split on display |
| `notes` | text | Free text |
| `created_at` | double | Unix seconds |

### Derived enums and rules

- **Trade outcome** (`lib/trade-status.ts`): `win | break_even | loss | open`. `open` when `pnl`
  is null. Closed: `r >= 0.5` → win, `0 <= r < 0.5` → break-even, `r < 0` → loss; legacy fallback
  uses the sign of `pnl` when `r_multiple` is absent. Threshold constant `WIN_THRESHOLD_R = 0.5`.
- **R-multiple unit** (`lib/calc.ts:85-95`): `R = (pnl / risk_amount) × r_unit`, where `r_unit` is
  `risk_percent` when present, else `1`. A 0.5%-risk stop-out reads `-0.50R`. `r_multiple` is null
  unless a stop-loss and lot size are present.
- **Contract size** (`lib/calc.ts:7-38`): hard-coded table (XAUUSD 100, XAGUSD 5000, FX 100000,
  USOIL 1000, BTC/ETH 1) plus heuristics for suffixed/unknown symbols (default 100000).
- **Auto session** (`lib/calc.ts:101-108`): when the form leaves session blank, it is derived from
  the UTC hour as `Asia` / `London` / `New York` / `Sydney`.
  - *Mismatch to note:* these derived labels overlap only partly with the form's preset list
    (`Asian`, `Overlap`), so auto-derived and user-chosen sessions can differ in vocabulary.
- **Analytics dimensions** (`lib/analytics.ts:10-45`): time ranges `1D, 7D, 30D, 90D, YTD, ALL`;
  breakdown dimensions `symbol, setup_type, session, timeframe, emotional_state, followed_plan,
  direction, weekday, hour`.

## 4. What the product does (capabilities)

### Authentication and access

- **What the user can do:** create an account with email + password, confirm via emailed link, sign
  in, sign out.
- **Rules / side effects:** password minimum 8 characters; confirm-password must match; signup
  requires email confirmation (link lands on `/auth/callback`, which exchanges the code for a
  session). Unauthenticated requests to any non-public route redirect to `/login`; authenticated
  users hitting `/login` or `/signup` redirect to `/`. Server Actions independently re-check the
  session via `requireUser()`.
- **Entry points:** `/login`, `/signup`, `/auth/callback`, `proxy.ts`, `app/login/actions.ts`.
- **Status:** implemented. Password reset is **documented-only** (managed in the Supabase dashboard,
  `SUPABASE_SETUP.md:112`) — there is no in-app reset flow.

### Trade capture (core workflow)

- **What the user can do:** log a trade from the homepage form (symbol, direction, entry, exit,
  size, times), or from a **Quick Log** drawer on mobile. Add optional context: stop/target, risk %,
  timeframe, session, setup, emotion, followed-plan toggle, chart URL, comma-separated tags, notes.
- **Rules / side effects:** required fields are symbol, direction (`long`/`short`) and entry price
  (`app/actions.ts:41-57`); everything else optional. P&L, pips, risk amount, R:R and R-multiple are
  computed server-side from the submitted fields. Timestamps are computed in the browser as Unix
  seconds so the server never guesses a timezone (`app/actions.ts:29-39`). `chart_url` auto-fills to
  a TradingView chart link for the symbol when omitted (`lib/calc.ts:129-134`). Session auto-derives
  when blank. The form remembers the last-used context values in `localStorage`
  (`tradeFormLastValues`) and offers recent symbols as autocomplete (`fetchRecentSymbols`, 5 max).
  Lot-size presets `0.01, 0.1, 1.0, 5.0, 10`.
- **Entry points:** `/` homepage form (`components/TradeForm.tsx`), mobile FAB → Quick Log drawer
  (`components/QuickLogDrawer.tsx`, `components/BottomNav.tsx`), Server Action `addTrade`.
- **Status:** implemented.

### Position lifecycle and live prices

- **What the user can do:** see all open positions (no exit price) on the homepage and **Close at
  Market** by confirming an exit price.
- **Rules / side effects:** the close flow pre-fills the exit price from a live quote but requires
  user confirmation; closing sets `exit_time` to now and recomputes P&L/pips/R. Open-position prices
  are polled client-side every 15 seconds (`components/OpenPositions.tsx:21`) via `/api/price`.
  Closing an already-closed trade is a no-op.
- **Entry points:** homepage **Open Positions** panel; `closeTrade` Server Action; `/api/price`.
- **Status:** implemented (polling, not a streaming feed). Quote sources: Binance for crypto,
  Yahoo Finance for metals/forex/other (`lib/prices.ts`); returns 404 when no source resolves, and
  the UI falls back to manual entry.

### Trade management (list / detail / edit / delete)

- **What the user can do:** browse recent trades (homepage) and full history (`/trades`, up to 100),
  open a trade detail page, edit a trade, delete a trade.
- **Rules / side effects:** detail pages number the trade within the user's journal by entry time
  (`getTradePosition`). Desktop shows a spec-sheet table; mobile shows ticket rows with
  swipe-to-edit/delete. Delete requires a confirmation drawer/dialog. All mutations revalidate `/`,
  `/trades` and `/analytics`.
- **Entry points:** `/`, `/trades`, `/trades/[id]`, `/trades/[id]/edit`;
  `components/TradeList.tsx`, `EditTradeForm.tsx`, `DeleteTradeDrawer.tsx`, `SwipeRow.tsx`.
- **Status:** implemented.

### Analytics

- **What the user can do:** review a dashboard for a selected range (`1D…ALL`): KPI strip (net P&L,
  expectancy, profit factor, win rate, avg R, best/worst), equity curve with peak/max drawdown,
  R-multiple distribution histogram, discipline & timing (stop/risk coverage, plan-followed %,
  streaks, hold time), daily P&L calendar, and a breakdown table grouped by symbol, setup, session,
  timeframe, emotion, plan, direction, weekday, or hour.
- **Rules / side effects:** analytics run entirely client-side over up to 5000 closed trades loaded
  from `getClosedTrades` (`lib/analytics.ts`, `components/analytics/AnalyticsDashboard.tsx`). Daily
  and hourly buckets use the viewer's IANA timezone; the dashboard gates rendering behind a
  client-only mount signal to avoid hydration mismatches. No server-side aggregation.
- **Entry points:** `/analytics`.
- **Status:** implemented.

### Appearance

- **What the user can do:** switch theme between dark, light and system, persisted in
  `localStorage` and a cookie so SSR matches first paint.
- **Entry points:** theme toggle in the page header (`components/ThemeToggle.tsx`, `lib/theme.ts`).
- **Status:** implemented.

### Import / migration (operational, not in-app)

- **What it does:** one-time CLI copies every row from a legacy local SQLite `trades.db` into
  Supabase, assigns ownership to `OWNER_USER_ID` or the oldest auth user, skips duplicate ids, and
  re-syncs the identity sequence. An earlier migration SQL backfills `user_id` for pre-multi-user
  data.
- **Rules / side effects:** requires `POSTGRES_URL`; not exposed in the UI; manual, idempotent.
- **Entry points:** `scripts/migrate-trades.mjs` (`npm run migrate:supabase`),
  `scripts/migrations/0001_add_user_id.sql`.
- **Status:** implemented. There is **no** runtime import/export feature.

### Notifications

- **What the user gets:** in-app toast confirmations for saves/closes (`sonner`,
  `components/Toaster.tsx`). The only email is the Supabase signup-confirmation message.
- **Status:** partial — no email notifications, digests, alerts, or reminders.

### Not applicable in this product

Billing, admin console, teams/sharing, and feature flags are **absent** (see §8).

## 5. User journeys

1. **New user → first successful trade**
   1. Open `/signup`, enter email + password (≥ 8) + confirmation.
   2. Submit; Supabase emails a confirmation link; user sees "check your email" on `/login`.
   3. Click the link → `/auth/callback` exchanges the code for a session → redirected to `/`.
   4. Homepage shows the empty journal; user enters symbol/direction/entry/exit and saves.
   5. Toast "Trade logged"; the trade appears in Recent Trades and counts in the stats panel.

2. **Returning user's daily logging loop**
   1. Land on `/` (already authenticated).
   2. Form pre-fills remembered context values from `localStorage` and offers recent symbols.
   3. Enter the trade, optionally open "Add Context" to add stop/target, risk, timeframe, session,
      setup, emotion, plan, tags, notes.
   4. Save; stats and the open-positions panel refresh.

3. **Mobile quick log**
   1. On a phone, tap the center **+** FAB in the bottom dock.
   2. The Quick Log drawer slides up with all fields; recent symbols load for autocomplete.
   3. Save closes the drawer and refreshes the journal.

4. **Open → close position at market**
   1. A trade saved without an exit price appears under Open Positions with live P&L.
   2. Tap "Close at Market"; the drawer/dialog pre-fills the live price.
   3. Confirm; `exit_time` and P&L/R are computed and the position leaves Open Positions.

5. **Review a trade's detail**
   1. From the list (table row or mobile ticket), open `/trades/[id]`.
   2. See the result banner (P&L, R, pips, side), trade details, risk management, context stamps,
      journal (tags/notes) and the TradingView chart preview.
   3. Use Edit Trade or Delete.

6. **Analyse performance**
   1. Open `/analytics`; pick a range tab.
   2. Scan KPIs, equity curve/drawdown, R-distribution, discipline, calendar.
   3. Change "Group by" to pivot the breakdown (symbol/setup/session/emotion/…).

7. **Edit or delete a trade**
   1. Detail → Edit Trade → `/trades/[id]/edit`, change fields, save (revalidates the journal).
   2. Or delete: confirmation drawer/dialog → row removed from all surfaces.

8. **Failure / edge paths**
   - **Unauthenticated:** any protected route redirects to `/login`; signed-in users are bounced off
     `/login` and `/signup`.
   - **Bad signup input:** missing fields, short password, or mismatched confirmation redirect back
     with an error message.
   - **Expired/invalid confirm link:** `/auth/callback` redirects to `/login` with an error.
   - **No live price:** `/api/price` returns 404; the close flow falls back to manual exit entry.
   - **Empty states:** no trades → "No trades on record"; no closed trades in range → the equity
     curve shows an empty message.

## 6. Surfaces

**Web routes** (all rendered by this Next.js app; `dynamic = "force-dynamic"` on data pages):

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | authenticated | Home: log form, 30-day stats, open positions, 10 recent trades |
| `/trades` | authenticated | Full history (100), horizontal stats bar |
| `/trades/[id]` | authenticated | Trade detail |
| `/trades/[id]/edit` | authenticated | Edit trade |
| `/analytics` | authenticated | Analytics dashboard |
| `/login` | public | Sign in |
| `/signup` | public | Create account |
| `/auth/callback` | public | Email-confirmation code exchange (route handler) |
| `/api/price?symbol=` | gated by `proxy.ts` | Live price quote (Binance/Yahoo) |
| `/manifest.webmanifest`, `/icon-*.png` | public | PWA metadata and icons |

**Other clients:** none. The app is installable as a PWA (`display: standalone`,
`app/manifest.ts`) but has no separate mobile/desktop/CLI client, no worker, and no cron job.

**Access model:** two tiers only — public (`/login`, `/signup`, `/auth/*`) and authenticated
(everything else). No admin tier.

## 7. Integrations and external systems

Env var names only (see `.env.example`); no values are reproduced here.

| System | Used for | Location |
| --- | --- | --- |
| **Supabase Auth** (`@supabase/ssr`) | Email/password sign-in, signup, email confirmation, cookie session refresh | `lib/supabase/server.ts`, `app/login/actions.ts`, `app/auth/callback/route.ts`, `proxy.ts` |
| **Supabase Postgres** (`postgres` driver, `POSTGRES_URL`) | All trade persistence; RLS enabled with no policies so only the server role can read/write | `lib/db.ts`, `scripts/supabase-schema.sql` |
| **Binance public API** (`api.binance.com`) | Live crypto prices for close-at-market | `lib/prices.ts:26-36` |
| **Yahoo Finance chart API** (`query1.finance.yahoo.com`) | Live metals/forex/other prices | `lib/prices.ts:38-61` |
| **TradingView** | Auto-generated chart links, embeddable widget, and snapshot images via the CDN | `lib/calc.ts:114-134`, `lib/tradingview.ts`, `components/ChartPreview.tsx` |
| **Google Fonts via `next/font`** | Geist Mono (`--font-geist-mono`) | `app/layout.tsx:9-13` |

Environment variables: `POSTGRES_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
Optional migration variable: `OWNER_USER_ID` (`scripts/migrate-trades.mjs:71`).
No Stripe, Resend, OpenAI, S3, Sentry, PostHog, or other SaaS integrations exist in the code.

## 8. What it explicitly does NOT do

- **No billing or monetization.** No Stripe/subscription/tier code, no paywalls. The red `signal`
  color is a design accent for losses/danger, not a "Pro" gate.
- **No roles, admin, or moderation.** One role (authenticated user); no admin routes.
- **No teams, workspaces, or sharing.** Each account's journal is private and isolated by
  `user_id`; there is no invite or collaboration feature.
- **No broker/exchange sync and no order execution.** Trades are entered manually; the only
  external price use is a read-only quote for closing a position.
- **No real-time streaming.** Stats recompute on navigation/revalidation; only open-position prices
  poll (15s). *(README's "Real-time stats" is marketing shorthand, not a live feed.)*
- **No server-side analytics.** All metrics are computed in the browser from up to 5000 rows.
- **No in-app import/export.** No CSV/PDF/Sheets export; the only import is the one-time SQLite CLI
  script.
- **No settings/profile page.** Theme is the only user preference; account management (password
  reset, user deletion) happens in the Supabase dashboard.
- **No password-reset flow in the app** (documented-only; `SUPABASE_SETUP.md:112`).
- **No automated tests or CI** in the repository.
- **No documented ingestion API.** `lib/calc.ts`'s header comment mentions an "ingestion API", but
  no ingestion route exists — only `/api/price`. *(Documentation/code mismatch.)*

## 9. Glossary

- **Trade** — one journal entry: a symbol, a direction, an entry, and optionally an exit, size, risk
  and context.
- **Open position** — a trade with no `exit_price`/`pnl`; shown in the Open Positions panel with a
  live (polled) price.
- **Close at market** — confirming an exit price for an open position, which stamps `exit_time` and
  computes the result.
- **Outcome** — derived label `win` / `break_even` / `loss` / `open`; win threshold is R ≥ 0.5.
- **R-multiple** — profit divided by money risked, scaled by `risk_percent` so a full stop-out reads
  `-risk_percent` R; blank when no stop-loss/lot size was recorded.
- **R unit / risk %** — `risk_percent`; the % of account risked, used as the R denominator scale.
- **P&L** — realized profit/loss in the journal's single currency.
- **Pips** — raw price distance moved in the trade's direction (`exit − entry`, signed).
- **Lot size / contract size** — position size in standard lots and the units-per-lot multiplier
  used for P&L math.
- **Session** — the trading session a trade belongs to (e.g. London, New York); may be user-tagged
  or auto-derived from UTC.
- **Setup** — the trade pattern the user assigns (Breakout, Pullback, Reversal, …).
- **Emotion** — the user's emotional state when entering (Calm, FOMO, Revenge, …).
- **Followed plan** — boolean flag indicating whether the trade obeyed the trading plan.
- **Trade position (#N)** — a trade's 1-based ordinal within the user's journal by entry time.
- **Breakdown** — analytics table grouping results by one of nine dimensions.
- **Spec sheet** — the monochrome, hairline-ruled visual language used throughout the UI.

## 10. Handoff blurb

> **chrt** is a private, single-user trading journal built as one Next.js 16 App Router app. A user
> signs up with email/password (Supabase Auth + email confirmation), then logs trades by hand:
> symbol, direction (long/short), entry/exit prices, optional size, risk, timeframe, session, setup,
> emotion, plan flag, tags, notes and a TradingView chart link. The app computes P&L, pips,
> risk/reward and R-multiple, tracks open positions with a polled live price and a "close at
> market" flow, and provides a client-side analytics dashboard (KPIs, equity curve/drawdown,
> R-distribution, discipline, daily calendar, 9-way breakdown). The core objects are an auth
> **User** and their **Trades**, scoped by `user_id`; outcome is derived (win/break-even/loss/open,
> win at R ≥ 0.5, not stored). Integrations are Supabase (Auth + Postgres), Binance and Yahoo
> Finance for quotes, TradingView for charts, and Google Fonts. Do **not** assume billing, roles,
> admin, teams/sharing, broker sync, order execution, streaming, server-side analytics, CSV/PDF
> export, in-app password reset, or tests — none are implemented. This brief covers this app only.
