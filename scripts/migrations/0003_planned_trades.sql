-- chrt migration 0003: planned (not-yet-entered) trades + no-entry archive.
--
-- Adds an entry-lifecycle `status` to `trades` so a setup can be logged before
-- it triggers (a working limit order), then either marked entered or archived
-- as "good setup, no entry".
--
-- Semantics:
--   planned      waiting for the limit entry to trigger; never has an exit
--   entered      the position was taken (open until exit_price / pnl is set)
--   not_entered  archived: setup was valid but price never triggered
--
-- `closed` remains derived from exit_price / pnl (see lib/trade-status.ts), so
-- plan -> entered -> closed needs no status change at exit time.
--
-- Run in Supabase Dashboard -> SQL Editor -> New query.

ALTER TABLE public.trades
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'entered';

-- Existing rows are all real entries or closed trades.
UPDATE public.trades SET status = 'entered' WHERE status IS NULL;

ALTER TABLE public.trades
  DROP CONSTRAINT IF EXISTS trades_status_check;
ALTER TABLE public.trades
  ADD CONSTRAINT trades_status_check
  CHECK (status IN ('planned', 'entered', 'not_entered'));

CREATE INDEX IF NOT EXISTS idx_trades_user_status
  ON public.trades (user_id, status, entry_time DESC);

-- Extend the append-only event log with the two new lifecycle markers.
ALTER TABLE public.trade_events
  DROP CONSTRAINT IF EXISTS trade_events_kind_check;
ALTER TABLE public.trade_events
  ADD CONSTRAINT trade_events_kind_check CHECK (kind IN (
    'planned',
    'opened',
    'note',
    'sl_moved',
    'tp_moved',
    'partial',
    'size_changed',
    'emotion',
    'thesis',
    'closed',
    'not_entered'
  ));
