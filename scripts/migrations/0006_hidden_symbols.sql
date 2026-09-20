-- Migration 0006: per-user hidden symbol chips.
-- Run in Supabase Dashboard -> SQL Editor -> New query.
--
-- The log form offers symbol chips drawn from onboarding + trade history. A
-- user can hide chips they never trade; hidden symbols are filtered out of
-- every suggestion list. RLS is already enabled on profiles; a new column
-- inherits it.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS hidden_symbols TEXT[] NOT NULL DEFAULT '{}';
