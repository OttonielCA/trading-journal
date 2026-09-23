/**
 * Account-balance math shared by the app shell, trade form and analytics.
 * Pure functions only — no I/O, so they run on server and client alike.
 *
 * The model has two user-entered figures:
 *  - `startingBalance`: the account's original capital (e.g. 100000).
 *  - `currentBalance`:  what the account was worth at `balanceAsOf` (e.g. 98000).
 *
 * The live balance adds the realized P&L of trades that closed *after* the
 * snapshot, so logging a +1000 winner moves a 98000 account to 99000 without
 * the user re-entering anything. Trades that closed before the snapshot are
 * already baked into `currentBalance`.
 */

import type { Trade } from "./db";
import type { SizingBalance } from "./profile";

/** The time a trade is considered settled: its close, else its entry. */
function eventTime(
  t: Pick<Trade, "exit_time" | "entry_time">
): number {
  return t.exit_time ?? t.entry_time;
}

type PnlTrade = Pick<Trade, "pnl" | "exit_time" | "entry_time">;

/**
 * Realized P&L of closed trades that settled strictly after `asOf`. A null
 * `asOf` counts every closed trade (used when no snapshot time is known).
 */
export function pnlAfter(trades: PnlTrade[], asOf: number | null): number {
  let sum = 0;
  for (const t of trades) {
    if (t.pnl == null) continue;
    if (asOf != null && eventTime(t) <= asOf) continue;
    sum += t.pnl;
  }
  return sum;
}

/**
 * The account's live balance: the current snapshot (falling back to the
 * original when only that is known) plus P&L settled after the snapshot.
 * Null when neither balance is known.
 */
export function liveBalance(
  startingBalance: number | null,
  currentBalance: number | null,
  pnlAfterSnapshot: number
): number | null {
  const snapshot = currentBalance ?? startingBalance;
  if (snapshot == null) return null;
  return snapshot + pnlAfterSnapshot;
}

/** True when `value` is usable as a position-sizing base. */
function usableBalance(value: number | null): value is number {
  return value != null && Number.isFinite(value) && value > 0;
}

/**
 * The balance risk-% position sizing is calculated from: the live current
 * balance, or the original, per the trader's preference. Null when the chosen
 * balance isn't usable (e.g. selecting "starting" before one was entered).
 */
export function sizingBase(
  startingBalance: number | null,
  live: number | null,
  preference: SizingBalance
): number | null {
  const chosen = preference === "starting" ? startingBalance : live;
  if (usableBalance(chosen)) return chosen;
  // Fall back to whichever balance exists so sizing still works.
  if (usableBalance(live)) return live;
  if (usableBalance(startingBalance)) return startingBalance;
  return null;
}

/**
 * Account return since the original capital, as a fraction (0.05 = +5%). Null
 * when the original balance is unknown or non-positive.
 */
export function accountReturnPct(
  startingBalance: number | null,
  live: number | null
): number | null {
  if (!usableBalance(startingBalance) || live == null) return null;
  return (live - startingBalance) / startingBalance;
}

/**
 * Account P&L since the original balance, in the account currency: the live
 * balance minus the original. Null when either balance is unknown.
 */
export function accountPnl(
  startingBalance: number | null,
  live: number | null
): number | null {
  if (startingBalance == null || live == null) return null;
  return live - startingBalance;
}
