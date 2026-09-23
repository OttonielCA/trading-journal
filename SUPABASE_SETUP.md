# Supabase Migration — Setup Instructions

The app now stores trades in Supabase (Postgres) and is protected by Supabase
email + password login. Follow these steps in order.

## 1. Create the Supabase project

1. Go to https://supabase.com → **New project** (free tier is fine).
2. Pick a name (e.g. `chrt`), any region close to you, and set a
   **database password** (save it — you'll need it in step 3).

## 2. Create the table

1. In the Supabase dashboard open **SQL Editor** → **New query**.
2. Copy the full contents of `scripts/supabase-schema.sql` into the editor and
   click **Run**.
3. Verify: **Table Editor** → `trades` table exists with no rows.

## 3. Create your login user

> **New installs:** you can skip this and just use the app's **Create account**
> link on `/login` — signup is self-serve now and requires email confirmation
> (see step 3b).

1. **Authentication → Users → Add user → Create new user**.
2. Enter your email + password and enable **Auto Confirm User**.
3. (Optional) Under **Authentication → Sign In / Providers → Email**, you can
   disable "Confirm email" — this app only uses direct password sign-in.

## 3b. Enable email confirmation (signup)

1. **Authentication → Sign In / Providers → Email**: ensure **Confirm email**
   is **enabled**.
2. **Authentication → URL Configuration → Redirect URLs**: add
   `http://localhost:3000/auth/callback` and your deployed
   `https://your-app.vercel.app/auth/callback`.
3. Set **Site URL** to your deployed URL (or `http://localhost:3000` locally).
4. The signup form sends new users a confirmation email; the link lands on
   `/auth/callback`, which exchanges the code for a session.

## 3c. Scope trades to users (upgrading an existing project)

If you already had a `trades` table before multi-user support, run the
migration **before** deploying this version — the app now filters every query
by `user_id`:

1. **SQL Editor → New query** and run `scripts/migrations/0001_add_user_id.sql`.
2. The migration adds `user_id`, assigns existing rows to the oldest account,
   and adds a `(user_id, entry_time)` index.
3. If you have more than one account and need a different owner, follow the
   comment at the top of that file.

## 3d. Add the management event log (upgrading an existing project)

Live trade management stores notes and actions in a new `trade_events` table
and adds display-only mirror columns to `trades`. On an existing project:

1. **SQL Editor → New query** and run `scripts/migrations/0002_trade_events.sql`.
2. The migration creates `trade_events` (with RLS) and adds
   `current_stop_price`, `current_take_profit_price`, `current_lot_size` and
   `last_managed_at` to `trades`. Entry values are left untouched, so existing
   R-multiples do not change.


## 3e. Add the daily recall journal (upgrading an existing project)

The end-of-day recall is stored in a new `daily_recalls` table (one row per
user, per local calendar day). On an existing project:

1. **SQL Editor → New query** and run `scripts/migrations/0008_daily_recalls.sql`.
2. The migration creates `daily_recalls` with RLS enabled and a
   `UNIQUE (user_id, day)` constraint, so saving a day edits its note in place.

## 3f. Add per-user symbol aliases (upgrading an existing project)

Untracked tickers (e.g. `XAU` instead of `XAUUSD`) must be mapped to a
canonical symbol + market once; the mapping is remembered per user.

1. **SQL Editor → New query** and run `scripts/migrations/0009_symbol_aliases.sql`.
2. The migration adds a `symbol_aliases JSONB` column to `profiles`. Until it
   runs, saving a disambiguated symbol will fail.

## 3g. Split the account balance into original + current (upgrading an existing project)

The journal now tracks an **original** balance and a **current** balance
snapshot, adds the P&L of trades closed since the snapshot to show a live
balance and return %, and lets the user choose which balance position sizing
uses. On an existing project:

1. **SQL Editor → New query** and run `scripts/migrations/0010_balance_split.sql`.
2. The migration renames `profiles.account_balance` to `starting_balance`, adds
   `current_balance`, `balance_as_of`, `sizing_balance` and
   `balance_setup_completed_at`, and backfills existing rows.
3. Existing accounts (whose `balance_setup_completed_at` is NULL) see a one-time
   dialog to confirm their original and current balances. Until the migration
   runs, account reads and writes will fail.

## 4. Fill in `.env.local`

Copy `.env.example` to `.env.local`, then fill in three values:

- **POSTGRES_URL** — in the dashboard click **Connect** (top bar) →
  **Connection string → Transaction pooler** (port `6543`). Use that URI and
  replace `[YOUR-PASSWORD]` with the database password from step 1.
- **NEXT_PUBLIC_SUPABASE_URL** — **Project Settings → API → Project URL**.
- **NEXT_PUBLIC_SUPABASE_ANON_KEY** — **Project Settings → API → anon public**.

## 5. Import your existing trades

The one-off SQLite → Supabase importer (`scripts/migrate-trades.mjs`) has been
removed now that the data has been migrated. If you ever need it again, recover
it from git history and run it with `node --env-file=.env.local`.

## 6. Verify locally

```bash
npm run dev
```

- Visiting the app now redirects to `/login`.
- Sign in with the user from step 3.
- Check your imported trades appear and adding/editing/closing a trade works.

## 7. Deploy to Vercel

1. Push this branch/repo to GitHub.
2. On https://vercel.com → **Add New Project** → import the repo (framework
   auto-detects Next.js).
3. Under **Environment Variables**, add the same three values from step 4
   (`POSTGRES_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   for **Production, Preview, and Development**.
4. **Deploy**.

## 8. Use it on your phone

1. Open the Vercel URL in the phone browser and sign in once.
2. **Add to Home Screen** (iOS: Share → Add to Home Screen; Android:
   menu → Install app) — it runs as a standalone app via the PWA manifest.
3. Data lives in Supabase, so phone and desktop see the same journal, and
   nothing is lost between sessions or deploys.

## Notes

- **Auth**: every route (including Server Actions) is gated by
  `proxy.ts`; unauthenticated requests redirect to `/login`. Server Actions
  also re-check the session via `requireUser()`.
- **RLS**: the `trades` table has Row Level Security enabled with no policies —
  the public REST API can't touch it. The app connects with the postgres role
  via the pooler connection string.
- **Password reset**: manage your login user in Supabase
  (**Authentication → Users**).
