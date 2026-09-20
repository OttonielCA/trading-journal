-- Migration 0007: target R:R on trades, and per-symbol contract overrides.
-- Run in Supabase Dashboard -> SQL Editor -> New query.

-- Optional, user-recorded target risk:reward. Informational only: P&L, R and
-- position sizing are still derived from entry/stop/target/exit and balance.
ALTER TABLE public.trades
  ADD COLUMN IF NOT EXISTS target_rr DOUBLE PRECISION;

-- Per-symbol instrument overrides (contract size / lot step / min lot), used
-- when the built-in table doesn't match the user's broker.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS symbol_specs JSONB NOT NULL DEFAULT '{}'::jsonb;
