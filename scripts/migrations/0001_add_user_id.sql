-- Migration 0001: scope trades to their owning user.
-- Run in Supabase Dashboard -> SQL Editor -> New query.
--
-- Before running, decide how existing rows should be assigned. If you have a
-- single existing account, the backfill below assigns every unowned trade to
-- the oldest auth user automatically. If you have multiple accounts, replace
-- the subquery with the specific UUID:
--
--   UPDATE public.trades SET user_id = '<that-users-uuid>' WHERE user_id IS NULL;

ALTER TABLE public.trades
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users (id) ON DELETE CASCADE;

-- Backfill: hand pre-existing rows to the oldest account.
UPDATE public.trades
SET user_id = (SELECT id FROM auth.users ORDER BY created_at ASC LIMIT 1)
WHERE user_id IS NULL;

-- Only enforce NOT NULL once every row has an owner. This raises a clear error
-- if there were no auth users to backfill from, rather than silently failing.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.trades WHERE user_id IS NULL) THEN
    RAISE EXCEPTION
      'Some trades still have no user_id. Assign them manually before continuing.';
  END IF;
END $$;

ALTER TABLE public.trades ALTER COLUMN user_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_trades_user_entry
  ON public.trades (user_id, entry_time DESC);
