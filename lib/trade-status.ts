import type { Trade } from "@/lib/db";

export const WIN_THRESHOLD_R = 0.5;

export type TradeOutcome = "win" | "break_even" | "loss" | "open";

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
