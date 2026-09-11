"use client";

import { Trade } from "@/lib/db";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getTradeOutcome } from "@/lib/trade-status";
import { formatTradeDateTime } from "@/lib/dates";

interface TradeListProps {
  trades: Trade[];
  showViewAllButton?: boolean;
}

function outcomeText(outcome: string): string {
  return outcome === "win"
    ? "text-gain"
    : outcome === "loss"
      ? "text-loss"
      : "text-be";
}

export default function TradeList({
  trades,
  showViewAllButton = true,
}: TradeListProps) {
  const router = useRouter();

  if (trades.length === 0) {
    return (
      <div className="border border-hair bg-panel p-12 text-center">
        <p className="spec-label-strong">No trades on record</p>
        <p className="mt-2 text-sm text-dim">Log your first trade above.</p>
      </div>
    );
  }

  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <span className="spec-label-strong">Recent Trades</span>
        {showViewAllButton && (
          <Link
            href="/trades"
            className="font-mono text-[11px] uppercase tracking-[0.14em] text-dim transition-colors hover:text-ink"
          >
            View all →
          </Link>
        )}
      </div>

      {/* Desktop: spec-sheet table */}
      <table className="hidden w-full table-fixed border-collapse text-sm sm:table">
        <thead>
          <tr className="border-b border-hair">
            {[
              ["Date", "text-left"],
              ["Symbol", "text-left"],
              ["Dir", "text-left"],
              ["Entry", "text-right"],
              ["Exit", "text-right"],
              ["Size", "text-right"],
              ["P&L", "text-right"],
              ["R", "text-right"],
            ].map(([label, align]) => (
              <th
                key={label}
                className={`spec-label py-3 font-normal ${align}`}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {trades.map((trade) => {
            const outcome = getTradeOutcome(trade);
            const dateStr = formatTradeDateTime(trade.entry_time);
            return (
              <tr
                key={trade.id}
                onClick={() => router.push(`/trades/${trade.id}`)}
                className="cursor-pointer border-b border-hair transition-colors hover:bg-ink/5"
              >
                <td className="py-3.5 font-mono text-xs text-dim">{dateStr}</td>
                <td className="py-3.5 font-heading font-bold tracking-tight">
                  {trade.symbol}
                </td>
                <td
                  className={`py-3.5 font-mono text-[11px] uppercase ${
                    trade.direction === "long" ? "text-gain" : "text-loss"
                  }`}
                >
                  {trade.direction}
                </td>
                <td className="data py-3.5 text-right">
                  ${trade.entry_price.toFixed(2)}
                </td>
                <td className="data py-3.5 text-right">
                  {trade.exit_price ? `$${trade.exit_price.toFixed(2)}` : "—"}
                </td>
                <td className="data py-3.5 text-right">
                  {trade.lot_size || "—"}
                </td>
                <td
                  className={`data py-3.5 text-right font-semibold ${outcomeText(
                    outcome
                  )}`}
                >
                  {trade.pnl !== null && trade.pnl !== undefined
                    ? `${trade.pnl > 0 ? "+" : ""}$${trade.pnl.toFixed(2)}`
                    : "—"}
                </td>
                <td
                  className={`data py-3.5 text-right ${
                    trade.r_multiple && trade.r_multiple > 0
                      ? "text-gain"
                      : trade.r_multiple && trade.r_multiple < 0
                        ? "text-loss"
                        : "text-dim"
                  }`}
                >
                  {trade.r_multiple !== null && trade.r_multiple !== undefined
                    ? `${trade.r_multiple > 0 ? "+" : ""}${trade.r_multiple.toFixed(2)}R`
                    : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Mobile: trade tickets */}
      <div className="divide-y divide-hair border-y border-hair sm:hidden">
        {trades.map((trade) => {
          const outcome = getTradeOutcome(trade);
          const dateStr = formatTradeDateTime(trade.entry_time);

          const pnl = trade.pnl;
          const pnlFormatted =
            pnl !== null && pnl !== undefined
              ? `${pnl > 0 ? "+" : pnl < 0 ? "-" : ""}$${Math.abs(pnl).toFixed(2)}`
              : null;

          const contextChips = [trade.setup_type, trade.timeframe, trade.session]
            .filter(Boolean) as string[];

          return (
            <div
              key={trade.id}
              onClick={() => router.push(`/trades/${trade.id}`)}
              className="cursor-pointer px-1 py-4 transition-colors active:bg-ink/5"
              style={{ touchAction: "manipulation" }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-baseline gap-2">
                  <span className="font-heading text-lg font-bold tracking-tight">
                    {trade.symbol}
                  </span>
                  <span
                    className={`stamp ${
                      trade.direction === "long" ? "text-gain" : "text-loss"
                    }`}
                  >
                    {trade.direction}
                  </span>
                  {outcome === "open" && (
                    <span className="stamp text-be">Open</span>
                  )}
                </div>
                <span
                  className={`data shrink-0 text-lg font-semibold ${
                    pnl != null ? outcomeText(outcome) : "text-dim"
                  }`}
                >
                  {pnlFormatted ?? "—"}
                  {outcome === "break_even" && (
                    <span className="ml-1.5 font-mono text-[10px] font-normal">
                      BE
                    </span>
                  )}
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-dim">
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
                Entry ${trade.entry_price.toFixed(2)}
                {trade.exit_price && ` · Exit $${trade.exit_price.toFixed(2)}`}
                {trade.lot_size && ` · ${trade.lot_size} lot`}
              </div>

              {contextChips.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {contextChips.map((chip) => (
                    <span
                      key={chip}
                      className="border border-hair px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-dim"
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
        })}
      </div>
    </>
  );
}
