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

export default function TradeList({ trades, showViewAllButton = true }: TradeListProps) {
  const router = useRouter();

  if (trades.length === 0) {
    return (
      <div className="border border-white/20 p-12 text-center">
        <p className="text-white/60">No trades yet. Log your first trade above.</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xs tracking-wider text-white/60 uppercase">
          Recent Trades
        </h2>
        {showViewAllButton && (
          <Link
            href="/trades"
            className="text-sm text-white/60 hover:text-white transition-colors"
          >
            View all →
          </Link>
        )}
      </div>
      {/* Desktop table */}
      <table className="hidden sm:table table-fixed brutalist-table w-full">
        <thead>
          <tr>
            <th className="w-32 text-left py-3 text-xs tracking-wider text-white/60">
              DATE
            </th>
            <th className="w-24 text-left py-3 text-xs tracking-wider text-white/60">
              SYMBOL
            </th>
            <th className="w-24 text-left py-3 text-xs tracking-wider text-white/60">
              DIRECTION
            </th>
            <th className="w-28 text-right py-3 text-xs tracking-wider text-white/60">
              ENTRY
            </th>
            <th className="w-28 text-right py-3 text-xs tracking-wider text-white/60">
              EXIT
            </th>
            <th className="w-24 text-right py-3 text-xs tracking-wider text-white/60">
              LOT SIZE
            </th>
            <th className="w-28 text-right py-3 text-xs tracking-wider text-white/60">
              P&L
            </th>
            <th className="w-24 text-right py-3 text-xs tracking-wider text-white/60">
              R
            </th>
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
                className="border-b border-white/10 hover:bg-white/5 transition-colors cursor-pointer"
              >
                <td className="w-32 py-4 text-sm text-white/60">{dateStr}</td>
                <td className="w-24 py-4 font-semibold">{trade.symbol}</td>
                <td className="w-24 py-4">
                  <span
                    className={`text-xs tracking-wider ${
                      trade.direction === "long"
                        ? "text-[#22d3ee]"
                        : "text-[#fb7185]"
                    }`}
                  >
                    {trade.direction.toUpperCase()}
                  </span>
                </td>
                <td className="w-28 py-4 text-right tabular-nums">
                  ${trade.entry_price.toFixed(2)}
                </td>
                <td className="w-28 py-4 text-right tabular-nums">
                  {trade.exit_price ? `$${trade.exit_price.toFixed(2)}` : "—"}
                </td>
                <td className="w-24 py-4 text-right tabular-nums">
                  {trade.lot_size || "—"}
                </td>
                <td className="w-28 py-4 text-right tabular-nums">
                  {trade.pnl !== null && trade.pnl !== undefined ? (
                    <span
                      className={`font-semibold ${
                        outcome === "win"
                          ? "text-[#22d3ee]"
                          : outcome === "loss"
                          ? "text-[#fb7185]"
                          : "text-white/60"
                      }`}
                    >
                      {trade.pnl > 0 ? "+" : ""}${trade.pnl.toFixed(2)}
                      {outcome === "break_even" && <span className="ml-2 text-xs">BE</span>}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="w-24 py-4 text-right tabular-nums">
                  {trade.r_multiple !== null && trade.r_multiple !== undefined ? (
                    <span
                      className={`font-semibold ${
                        trade.r_multiple > 0
                          ? "text-[#22d3ee]"
                          : trade.r_multiple < 0
                          ? "text-[#fb7185]"
                          : ""
                      }`}
                    >
                      {trade.r_multiple > 0 ? "+" : ""}
                      {trade.r_multiple.toFixed(2)}R
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Mobile compact cards */}
      <div className="sm:hidden">
        {trades.map((trade) => {
          const outcome = getTradeOutcome(trade);
          const dateStr = formatTradeDateTime(trade.entry_time);

          const pnl = trade.pnl;
          const pnlFormatted =
            pnl !== null && pnl !== undefined
              ? `${pnl > 0 ? "+" : pnl < 0 ? "-" : ""}$${Math.abs(pnl).toFixed(2)}`
              : null;
          const pnlColor =
            outcome === "win"
              ? "text-[#22d3ee]"
              : outcome === "loss"
              ? "text-[#fb7185]"
              : "text-white/60";

          const contextChips = [trade.setup_type, trade.timeframe, trade.session]
            .filter(Boolean) as string[];

          return (
            <div
              key={trade.id}
              onClick={() => router.push(`/trades/${trade.id}`)}
              className="border-b border-white/10 px-1 py-3.5 cursor-pointer active:bg-white/5 transition-colors"
              style={{ touchAction: "manipulation" }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-base font-semibold">
                    {trade.symbol}
                  </span>
                  <span
                    className={`shrink-0 text-[10px] tracking-wider ${
                      trade.direction === "long"
                        ? "text-[#22d3ee]"
                        : "text-[#fb7185]"
                    }`}
                  >
                    {trade.direction.toUpperCase()}
                  </span>
                  {outcome === "open" && (
                    <span className="shrink-0 border border-white/15 px-1.5 py-0.5 text-[10px] tracking-wider text-white/40">
                      OPEN
                    </span>
                  )}
                </div>
                <span
                  className={`shrink-0 text-base font-semibold tabular-nums ${
                    pnl != null ? pnlColor : "text-white/40"
                  }`}
                >
                  {pnlFormatted ?? "—"}
                  {outcome === "break_even" && (
                    <span className="ml-1.5 text-[10px] font-normal">BE</span>
                  )}
                </span>
              </div>

              <div className="mt-1 flex items-center justify-between text-xs text-white/40">
                <span>{dateStr}</span>
                {trade.r_multiple !== null && trade.r_multiple !== undefined && (
                  <span
                    className={`tabular-nums ${
                      trade.r_multiple > 0
                        ? "text-[#22d3ee]"
                        : trade.r_multiple < 0
                        ? "text-[#fb7185]"
                        : ""
                    }`}
                  >
                    {trade.r_multiple > 0 ? "+" : ""}
                    {trade.r_multiple.toFixed(2)}R
                  </span>
                )}
              </div>

              <div className="mt-1.5 text-xs tabular-nums text-white/60">
                Entry ${trade.entry_price.toFixed(2)}
                {trade.exit_price && ` · Exit $${trade.exit_price.toFixed(2)}`}
                {trade.lot_size && ` · ${trade.lot_size} lot`}
              </div>

              {contextChips.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {contextChips.map((chip) => (
                    <span
                      key={chip}
                      className="border border-white/10 px-1.5 py-0.5 text-[10px] text-white/50"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              )}

              {trade.notes && (
                <p className="mt-2 line-clamp-2 text-xs text-white/50">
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
