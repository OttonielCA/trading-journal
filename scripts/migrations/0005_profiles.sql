-- Migration 0005: per-user onboarding profile.
-- Run in Supabase Dashboard -> SQL Editor -> New query.
--
-- One row per auth user, written by the onboarding wizard. Typed columns hold
-- the answers the app reads (form defaults, option lists); `extra` holds the
-- long tail so new questions need no migration.
--
-- Deliberately NO backfill: existing accounts have no row here, so the
-- authenticated shell gates them into /onboarding on their next visit.

CREATE TABLE IF NOT EXISTS public.profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name TEXT,
  experience_level TEXT
    CHECK (experience_level IN ('new', 'lt_1y', '1_3y', '3_5y', '5y_plus')),
  account_type TEXT
    CHECK (account_type IN ('retail', 'funded', 'demo')),
  base_currency TEXT,
  -- Private to the user; used only to contextualize risk and drawdown.
  account_balance DOUBLE PRECISION,
  default_risk_percent DOUBLE PRECISION,
  trading_style TEXT
    CHECK (trading_style IN ('scalping', 'intraday', 'swing', 'position')),
  markets TEXT[] NOT NULL DEFAULT '{}',
  symbols TEXT[] NOT NULL DEFAULT '{}',
  setups TEXT[] NOT NULL DEFAULT '{}',
  timeframes TEXT[] NOT NULL DEFAULT '{}',
  sessions TEXT[] NOT NULL DEFAULT '{}',
  goals TEXT[] NOT NULL DEFAULT '{}',
  goals_note TEXT,
  referral_source TEXT,
  extra JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Resume point for the wizard. 0 = not started, 1..N = last saved step.
  onboarding_step INTEGER NOT NULL DEFAULT 0,
  onboarding_completed_at DOUBLE PRECISION,
  created_at DOUBLE PRECISION NOT NULL DEFAULT EXTRACT(EPOCH FROM now()),
  updated_at DOUBLE PRECISION NOT NULL DEFAULT EXTRACT(EPOCH FROM now())
);

-- Lock the table down from the anon/public Data API: RLS enabled with no
-- policies means only the server-side postgres connection (which bypasses RLS
-- and sits behind the auth proxy) can read or write rows.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
