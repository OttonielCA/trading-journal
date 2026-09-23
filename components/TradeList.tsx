"use client";

import { useState } from "react";
import type { Trade } from "@/lib/db";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Repeat } from "lucide-react";
import { getTradeOutcome, getTradeStage } from "@/lib/trade-status";
import { formatTradeDateTime } from "@/lib/dates";
import TradeTicket from "@/components/TradeTicket";
import SwipeRow from "@/components/SwipeRow";
import DeleteTradeDrawer from "@/components/DeleteTradeDrawer";
import TradeQuickView from "@/components/analytics/TradeQuickView";
import { useQuickLog } from "@/components/QuickLogController";
import { usePersonalization } from "@/components/TradePersonalization";
import { tradePrefill } from "@/lib/personalization";
import { formatMoney } from "@/lib/money";
import { formatPrice } from "@/components/analytics/format";

interface TradeListProps {
  trades: Trade[];
  showViewAllButton?: boolean;
  /** Render the list's own "Recent Trades" header (off when a parent supplies one). */
  showHeader?: boolean;
  /** Viewer's IANA timezone (from the server) for display formatting. */
  timeZone?: string;
  /** Enable swipe-to-edit/delete on the mobile ticket list. */
  swipeActions?: boolean;
  /** Called after a delete with the removed id; lets a paged list update locally. */
  onDeleted?: (id: number) => void;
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
  showHeader = true,
  timeZone,
  swipeActions = true,
  onDeleted,
}: TradeListProps) {
  const router = useRouter();
  const { openQuickLog } = useQuickLog();
  const currency = usePersonalization()?.baseCurrency ?? null;
  const [openId, setOpenId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Trade | null>(null);
  const [quickView, setQuickView] = useState<Trade | null>(null);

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
      {showHeader && (
        <div className="mb-5 flex items-center justify-between">
          <span className="spec-label-strong">Recent Trades</span>
          {showViewAllButton && (
            <Link
              href="/history"
              className="font-data text-[11px] uppercase tracking-[0.14em] text-dim transition-colors hover:text-ink"
            >
              View all →
            </Link>
          )}
        </div>
      )}

      {/* Desktop: spec-sheet table */}
      <table className="hidden w-full table-fixed border-collapse text-sm sm:table">
        <thead>
          <tr className="border-b border-hair">
            {[
              ["Date", "text-left"],
              ["Symbol", "text-left"],
              ["Dir", "text-left"],
              ["Entry", "text-right"],
              ["Close", "text-right"],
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
            const stage = getTradeStage(trade);
            const dateStr = formatTradeDateTime(trade.entry_time, timeZone);
            return (
              <tr
                key={trade.id}
                onClick={() => setQuickView(trade)}
                className="cursor-pointer border-b border-hair transition-colors hover:bg-ink/5"
              >
                <td className="py-3.5 font-data text-xs text-dim">{dateStr}</td>
                <td className="py-3.5 data font-semibold tracking-tight">
                  <span className="flex items-center gap-2">
                    {trade.symbol}
                    {stage === "planned" && (
                      <span className="stamp stamp-xs text-dim">Planned</span>
                    )}
                    {stage === "not_entered" && (
                      <span className="stamp stamp-xs text-dim">No Entry</span>
                    )}
                  </span>
                </td>
                <td
                  className={`py-3.5 font-data text-[11px] uppercase ${
                    trade.direction === "long" ? "text-gain" : "text-loss"
                  }`}
                >
                  {trade.direction}
                </td>
                <td className="data py-3.5 text-right">
                  ${formatPrice(trade.entry_price)}
                </td>
                <td className="data py-3.5 text-right">
                  {trade.exit_price ? `$${formatPrice(trade.exit_price)}` : "—"}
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
                    ? formatMoney(trade.pnl, currency, { sign: true })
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

      {/* Mobile: trade tickets, swipe left to reveal edit/delete */}
      <div className="divide-y divide-hair border-y border-hair sm:hidden">
        {trades.map((trade) => {
          const ticket = (
            <TradeTicket
              trade={trade}
              timeZone={timeZone}
              onOpen={() => setQuickView(trade)}
            />
          );

          if (!swipeActions || trade.id == null) {
            return <div key={trade.id}>{ticket}</div>;
          }

          const isOpen = openId === trade.id;
          return (
            <SwipeRow
              key={trade.id}
              open={isOpen}
              onOpenChange={(next) => setOpenId(next ? trade.id! : null)}
              actions={
                <>
                  <button
                    type="button"
                    tabIndex={isOpen ? 0 : -1}
                    aria-label={`Log ${trade.symbol} again`}
                    onClick={() => {
                      setOpenId(null);
                      openQuickLog(tradePrefill(trade));
                    }}
                    className="flex h-full flex-1 flex-col items-center justify-center gap-1 border-l border-hair bg-panel-2 font-data text-[10px] uppercase tracking-[0.12em] text-ink active:bg-ink/10"
                  >
                    <Repeat className="h-4 w-4" strokeWidth={1.5} />
                    Again
                  </button>
                  <Link
                    href={`/history/${trade.id}/edit`}
                    tabIndex={isOpen ? 0 : -1}
                    aria-label={`Edit trade ${trade.symbol}`}
                    className="flex h-full flex-1 flex-col items-center justify-center gap-1 border-l border-hair bg-panel-2 font-data text-[10px] uppercase tracking-[0.12em] text-ink active:bg-ink/10"
                  >
                    <Pencil className="h-4 w-4" strokeWidth={1.5} />
                    Edit
                  </Link>
                  <button
                    type="button"
                    tabIndex={isOpen ? 0 : -1}
                    aria-label={`Delete trade ${trade.symbol}`}
                    onClick={() => {
                      setOpenId(null);
                      setDeleteTarget(trade);
                    }}
                    className="flex h-full flex-1 flex-col items-center justify-center gap-1 border-l border-loss bg-signal/10 font-data text-[10px] uppercase tracking-[0.12em] text-loss active:bg-signal/20"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    Delete
                  </button>
                </>
              }
            >
              {ticket}
            </SwipeRow>
          );
        })}
      </div>

      <TradeQuickView
        trade={quickView ?? undefined}
        open={quickView != null}
        onOpenChange={(next) => {
          if (!next) setQuickView(null);
        }}
      />

      <DeleteTradeDrawer
        open={deleteTarget != null}
        onOpenChange={(next) => {
          if (!next) setDeleteTarget(null);
        }}
        tradeId={deleteTarget?.id ?? 0}
        label={deleteTarget?.symbol ?? ""}
        onDeleted={() => {
          const deletedId = deleteTarget?.id;
          setDeleteTarget(null);
          if (deletedId != null && onDeleted) onDeleted(deletedId);
          else router.refresh();
        }}
      />
    </>
  );
}
