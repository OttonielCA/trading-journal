-- Migration 0010: split the account balance into an original and a current
-- snapshot, and record the sizing preference.
-- Run in Supabase Dashboard -> SQL Editor -> New query.
--
-- `starting_balance` is the account's original capital (e.g. 100000).
-- `current_balance` is what the trader's account is actually worth as of
-- `balance_as_of`; the app adds the realized P&L of trades closed after that
-- timestamp to get the live balance (e.g. 98000 today, 99000 after a +1000 win).
-- `sizing_balance` decides which balance risk-% position sizing uses.
--
-- `balance_setup_completed_at` is NULL for accounts that onboarded before this
-- feature, so the app shows a one-time dialog to confirm both balances.
--
-- Backfill folds each existing single `account_balance` into both fields,
-- anchored at the profile's last update, so pre-existing journal P&L is
-- treated as already reflected in the current balance.

ALTER TABLE public.profiles
  RENAME COLUMN account_balance TO starting_balance;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS current_balance DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS balance_as_of DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS sizing_balance TEXT NOT NULL DEFAULT 'current'
    CHECK (sizing_balance IN ('starting', 'current')),
  ADD COLUMN IF NOT EXISTS balance_setup_completed_at DOUBLE PRECISION;

UPDATE public.profiles
SET current_balance = starting_balance,
    balance_as_of = COALESCE(updated_at, EXTRACT(EPOCH FROM now()))
WHERE current_balance IS NULL;
