"use client";

import { useRouter } from "next/navigation";
import type { Trade } from "@/lib/db";
import { getTradeOutcome, getTradeStage } from "@/lib/trade-status";
import { formatTradeDateTime } from "@/lib/dates";
import { usePersonalization } from "@/components/TradePersonalization";
import { formatMoney } from "@/lib/money";
import { formatPrice } from "@/components/analytics/format";

function outcomeText(outcome: string): string {
  return outcome === "win"
    ? "text-gain"
    : outcome === "loss"
      ? "text-loss"
      : "text-be";
}

/** Mobile trade row. Tapping opens the quick look; swiping is handled by SwipeRow. */
export default function TradeTicket({
  trade,
  timeZone,
  onOpen,
}: {
  trade: Trade;
  timeZone?: string;
  onOpen?: () => void;
}) {
  const router = useRouter();
  const currency = usePersonalization()?.baseCurrency ?? null;
  const outcome = getTradeOutcome(trade);
  const stage = getTradeStage(trade);
  const dateStr = formatTradeDateTime(trade.entry_time, timeZone);

  const pnl = trade.pnl;
  const pnlFormatted =
    pnl !== null && pnl !== undefined
      ? formatMoney(pnl, currency, { sign: true })
      : null;

  const contextChips = [trade.setup_type, trade.timeframe, trade.session].filter(
    Boolean
  ) as string[];

  return (
    <div
      onClick={() => (onOpen ? onOpen() : router.push(`/history/${trade.id}`))}
      className="cursor-pointer px-1 py-4 transition-colors active:bg-ink/5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="data text-lg font-semibold tracking-tight">
            {trade.symbol}
          </span>
          <span
            className={`stamp ${
              trade.direction === "long" ? "text-gain" : "text-loss"
            }`}
          >
            {trade.direction}
          </span>
          {stage === "open" && <span className="stamp text-be">Open</span>}
          {stage === "planned" && <span className="stamp text-dim">Planned</span>}
          {stage === "not_entered" && (
            <span className="stamp text-dim">No Entry</span>
          )}
        </div>
        <span
          className={`data shrink-0 text-lg font-semibold ${
            pnl != null ? outcomeText(outcome) : "text-dim"
          }`}
        >
          {pnlFormatted ?? "—"}
          {outcome === "break_even" && (
            <span className="ml-1.5 font-data text-[10px] font-normal">BE</span>
          )}
        </span>
      </div>

      <div className="mt-1.5 flex items-center justify-between font-data text-[10px] uppercase tracking-[0.12em] text-dim">
        <span>{dateStr}</span>
        {trade.r_multiple !== null && trade.r_multiple !== undefined && (
          <span
            className={`data ${
              trade.r_multiple > 0
                ? "text-gain"
                : trade.r_multiple < 0
                  ? "text-loss"
                  : ""
            }`}
          >
            {trade.r_multiple > 0 ? "+" : ""}
            {trade.r_multiple.toFixed(2)}R
          </span>
        )}
      </div>

      <div className="data mt-2 text-xs text-dim">
        Entry ${formatPrice(trade.entry_price)}
        {trade.exit_price && ` · Close $${formatPrice(trade.exit_price)}`}
        {trade.lot_size && ` · ${trade.lot_size} lot`}
      </div>

      {contextChips.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {contextChips.map((chip) => (
            <span
              key={chip}
              className="border border-hair px-1.5 py-0.5 font-data text-[10px] uppercase tracking-[0.1em] text-dim"
            >
              {chip}
            </span>
          ))}
        </div>
      )}

      {trade.notes && (
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-dim">
          {trade.notes}
        </p>
      )}
    </div>
  );
}
