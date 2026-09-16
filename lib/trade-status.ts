import type { Trade } from "@/lib/db";

export const WIN_THRESHOLD_R = 0.5;

export type TradeOutcome = "win" | "break_even" | "loss" | "open";

/** Coarse lifecycle stage for list/detail badges. */
export type TradeStage = "planned" | "not_entered" | "open" | "closed";

/**
 * A trade counts as closed once it has an exit price or a realised P&L. Either
 * signal alone is enough: a trade can be closed before its size (and therefore
 * its P&L) is known, and legacy rows can carry P&L without revisiting the exit.
 */
export function isTradeClosed(
  trade: Pick<Trade, "exit_price" | "pnl">
): boolean {
  return trade.exit_price != null || trade.pnl != null;
}

/** Classifies a closed trade using R when available, with a legacy P&L fallback. */
export function getTradeOutcome(trade: Pick<Trade, "pnl" | "r_multiple">): TradeOutcome {
  if (trade.pnl == null) return "open";

  if (trade.r_multiple != null) {
    if (trade.r_multiple >= WIN_THRESHOLD_R) return "win";
    if (trade.r_multiple >= 0) return "break_even";
    return "loss";
  }

  if ((trade.pnl ?? 0) > 0) return "win";
  if ((trade.pnl ?? 0) < 0) return "loss";
  return "break_even";
}

/**
 * The lifecycle stage a trade is in. `planned` / `not_entered` come from the
 * stored status; `closed` stays derived from exit/P&L so an entered trade
 * needs no status write when it exits.
 */
export function getTradeStage(
  trade: Pick<Trade, "status" | "exit_price" | "pnl">
): TradeStage {
  if (trade.status === "planned") return "planned";
  if (trade.status === "not_entered") return "not_entered";
  return isTradeClosed(trade) ? "closed" : "open";
}
