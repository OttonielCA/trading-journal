-- chrt migration 0004: recompute stored R-multiples with classic R.
--
-- Earlier versions scaled R by the declared `risk_percent`, which is only
-- correct when a trade's stop risk happens to equal that percent of account.
-- R is now the fraction of the money actually risked:
--
--   r_multiple = pnl / risk_amount
--
-- so losing the full stop is always -1R (a $1000 stop risk losing $400 is
-- -0.40R), independent of `risk_percent`. `risk_percent` remains display-only.
--
-- Recomputes from the already-stored `pnl` and `risk_amount`, so no contract
-- size lookup is needed and realised P&L is left untouched.
--
-- Run in Supabase Dashboard -> SQL Editor -> New query.

UPDATE public.trades
SET r_multiple = CASE
  WHEN pnl IS NOT NULL AND risk_amount IS NOT NULL AND risk_amount > 0
    THEN pnl / risk_amount
  ELSE NULL
END;
