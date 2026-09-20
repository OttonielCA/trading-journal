-- Migration 0009: per-user symbol aliases.
-- Run in Supabase Dashboard -> SQL Editor -> New query.
--
-- When a trader logs a ticker we can't resolve to an exact instrument (for
-- example "XAU" instead of "XAUUSD"), the form makes them map it to a
-- canonical symbol + market once. That mapping is stored here, keyed by the
-- normalized alias, so the same ticker resolves automatically next time.
--
-- Shape: { "XAU": { "symbol": "XAUUSD", "market": "commodities" } }

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS symbol_aliases JSONB NOT NULL DEFAULT '{}'::jsonb;
