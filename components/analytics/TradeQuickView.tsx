"use client";

import { useState } from "react";
import Link from "next/link";
import { Repeat } from "lucide-react";
import type { Trade } from "@/lib/db";
import { getTradeOutcome } from "@/lib/trade-status";
import { formatTradeDateTimeLong } from "@/lib/dates";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuickLog } from "@/components/QuickLogController";
import { usePersonalization } from "@/components/TradePersonalization";
import { tradePrefill } from "@/lib/personalization";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { formatPrice, formatR, pnlColor, signedMoney } from "./format";

function outcomeClass(outcome: string): string {
  return outcome === "win"
    ? "text-gain"
    : outcome === "loss"
      ? "text-loss"
      : "text-be";
}

function signedNumber(n: number, digits = 2): string {
  return `${n > 0 ? "+" : ""}${n.toFixed(digits)}`;
}

function SpecRow({
  label,
  value,
  className = "",
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-hair py-2.5 last:border-b-0">
      <span className="spec-label">{label}</span>
      <span className={`data text-sm ${className}`}>{value}</span>
    </div>
  );
}

function Body({ trade }: { trade: Trade }) {
  const outcome = getTradeOutcome(trade);
  const currency = usePersonalization()?.baseCurrency ?? null;

  const hasRisk =
    trade.stop_loss_price ||
    trade.take_profit_price ||
    trade.risk_percent ||
    trade.risk_reward_ratio;

  const hasContext =
    trade.timeframe ||
    trade.session ||
    trade.setup_type ||
    trade.emotional_state ||
    trade.followed_plan != null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 divide-x divide-hair border border-hair">
        <div className="px-3 py-3">
          <div className="spec-label">P&L</div>
          <div
            className={`data mt-1.5 text-lg font-semibold ${outcomeClass(
              outcome
            )}`}
          >
            {trade.pnl != null ? signedMoney(trade.pnl, currency) : "—"}
          </div>
        </div>
        <div className="px-3 py-3">
          <div className="spec-label">R-Multiple</div>
          <div className={`data mt-1.5 text-lg font-semibold ${pnlColor(trade.r_multiple)}`}>
            {formatR(trade.r_multiple ?? null)}
          </div>
        </div>
        <div className="px-3 py-3">
          <div className="spec-label">Pips</div>
          <div className={`data mt-1.5 text-lg font-semibold ${pnlColor(trade.pips)}`}>
            {trade.pips != null ? signedNumber(trade.pips) : "—"}
          </div>
        </div>
      </div>

      <div>
        <div className="spec-label-strong mb-1">Details</div>
        <SpecRow label="Entry" value={`$${formatPrice(trade.entry_price)}`} />
        <SpecRow
          label="Close"
          value={trade.exit_price ? `$${formatPrice(trade.exit_price)}` : "—"}
        />
        <SpecRow label="Size" value={trade.lot_size ?? "—"} />
        <SpecRow label="Entry Time" value={formatTradeDateTimeLong(trade.entry_time)} />
        <SpecRow
          label="Close Time"
          value={
            trade.exit_time ? formatTradeDateTimeLong(trade.exit_time) : "—"
          }
        />
      </div>

      {hasRisk && (
        <div>
          <div className="spec-label-strong mb-1">Risk</div>
          <SpecRow
            label="Stop Loss"
            value={
              trade.stop_loss_price ? `$${formatPrice(trade.stop_loss_price)}` : "—"
            }
          />
          <SpecRow
            label="Take Profit"
            value={
              trade.take_profit_price
                ? `$${formatPrice(trade.take_profit_price)}`
                : "—"
            }
          />
          <SpecRow
            label="Risk %"
            value={
              trade.risk_percent != null
                ? `${trade.risk_percent.toFixed(1)}%`
                : "—"
            }
          />
          <SpecRow
            label="Risk : Reward"
            value={
              trade.risk_reward_ratio
                ? `1:${trade.risk_reward_ratio.toFixed(2)}`
                : "—"
            }
          />
        </div>
      )}

      {hasContext && (
        <div>
          <div className="spec-label-strong mb-2">Context</div>
          <div className="flex flex-wrap gap-1.5">
            {trade.timeframe && (
              <span className="stamp text-ink">{trade.timeframe}</span>
            )}
            {trade.session && (
              <span className="stamp text-ink">{trade.session}</span>
            )}
            {trade.setup_type && (
              <span className="stamp text-ink">{trade.setup_type}</span>
            )}
            {trade.emotional_state && (
              <span className="stamp text-ink">{trade.emotional_state}</span>
            )}
            {trade.followed_plan != null && (
              <span
                className={`stamp ${
                  trade.followed_plan ? "text-gain" : "text-loss"
                }`}
              >
                {trade.followed_plan ? "Plan Followed" : "Plan Broken"}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Actions({
  trade,
  onClose,
}: {
  trade: Trade;
  onClose: () => void;
}) {
  const { openQuickLog } = useQuickLog();

  return (
    <div className="flex w-full flex-col gap-2.5">
      <button
        type="button"
        onClick={() => {
          onClose();
          openQuickLog(tradePrefill(trade));
        }}
        title="New trade · same setup · now"
        className="btn btn-primary min-h-12 w-full"
      >
        <Repeat className="h-4 w-4" strokeWidth={1.5} />
        Log similar
      </button>
      <div className="flex gap-2.5">
        <Link
          href={`/history/${trade.id}`}
          onClick={onClose}
          className="btn min-h-12 flex-1"
        >
          View full trade ↗
        </Link>
        <button type="button" onClick={onClose} className="btn min-h-12 flex-1">
          Close
        </button>
      </div>
    </div>
  );
}

export default function TradeQuickView({
  trade,
  open,
  onOpenChange,
}: {
  trade: Trade | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();
  // Cache the last trade so the panel keeps its content through the close
  // animation: the parent clears `trade` the instant `open` goes false, which
  // would otherwise leave the drawer sliding away empty.
  const [shownTrade, setShownTrade] = useState(trade);
  if (trade && trade !== shownTrade) setShownTrade(trade);
  const view = trade ?? shownTrade;
  const outcome = view ? getTradeOutcome(view) : "open";

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent className="border-t border-hair bg-panel text-ink">
          {view && (
            <>
              <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
                <span className={`stamp self-start ${outcomeClass(outcome)}`}>
                  {outcome === "break_even" ? "Break Even" : outcome}
                </span>
                <DrawerTitle className="display-md mt-1.5 text-lg text-ink">
                  {view.symbol}
                  <span className="ml-2 font-data text-[11px] uppercase tracking-[0.14em] text-dim">
                    {view.direction}
                  </span>
                </DrawerTitle>
                <DrawerDescription className="sr-only">
                  Trade summary for {view.symbol}
                </DrawerDescription>
              </DrawerHeader>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                <Body trade={view} />
              </div>

              <DrawerFooter className="flex-row gap-2.5 border-t border-hair px-5 py-4">
                <Actions trade={view} onClose={() => onOpenChange(false)} />
              </DrawerFooter>
            </>
          )}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 border border-hair bg-panel p-0 sm:max-w-md">
        {view && (
          <>
            <DialogHeader className="border-b border-hair px-5 py-4 text-left">
              <DialogTitle className="display-md text-lg text-ink">
                {view.symbol}
                <span className="ml-2 font-data text-[11px] uppercase tracking-[0.14em] text-dim">
                  {view.direction}
                </span>
                <span className={`stamp ml-2 ${outcomeClass(outcome)}`}>
                  {outcome === "break_even" ? "BE" : outcome}
                </span>
              </DialogTitle>
              <DialogDescription className="sr-only">
                Trade summary for {view.symbol}
              </DialogDescription>
            </DialogHeader>

            <div className="max-h-[60vh] overflow-y-auto px-5 py-5">
              <Body trade={view} />
            </div>

            <div className="flex gap-2.5 border-t border-hair px-5 py-4">
              <Actions trade={view} onClose={() => onOpenChange(false)} />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
