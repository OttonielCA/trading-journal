"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Trade } from "@/lib/db";
import { closeTrade } from "@/app/actions";
import { formatPrice } from "@/components/analytics/format";
import { fromLocalDatetimeInput, toLocalDatetimeInput } from "@/lib/dates";
import { toast } from "sonner";
import ManagePosition from "@/components/ManagePosition";
import TimeInTrade from "@/components/TimeInTrade";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePersonalization } from "@/components/TradePersonalization";
import { formatMoney } from "@/lib/money";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface OpenPositionsProps {
  trades: Trade[];
  /** Event counts keyed by trade id, for the "N updates" badge. */
  eventCounts?: Record<number, number>;
}

export default function OpenPositions({
  trades,
  eventCounts = {},
}: OpenPositionsProps) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const currency = usePersonalization()?.baseCurrency ?? null;
  const [closingId, setClosingId] = useState<number | null>(null);
  const [exitDraft, setExitDraft] = useState("");
  const [whenDraft, setWhenDraft] = useState("");
  const [busy, setBusy] = useState(false);

  if (trades.length === 0) return null;

  function startClose(trade: Trade) {
    setClosingId(trade.id!);
    // Default to the take profit when one was set; otherwise leave it blank.
    setExitDraft(
      trade.take_profit_price != null ? String(trade.take_profit_price) : ""
    );
    setWhenDraft(toLocalDatetimeInput(Math.floor(Date.now() / 1000)));
  }

  function cancelClose() {
    setClosingId(null);
    setExitDraft("");
    setWhenDraft("");
  }

  async function confirmClose() {
    if (closingId == null) return;
    const exitPrice = parseFloat(exitDraft);
    if (!Number.isFinite(exitPrice) || exitPrice <= 0) return;
    const exitTime = fromLocalDatetimeInput(whenDraft);
    setBusy(true);
    try {
      const res = await closeTrade(closingId, exitPrice, exitTime);
      if (!res.ok) {
        toast.error(res.error ?? "Could not close position");
        return;
      }
      cancelClose();
      toast.success("Position closed", {
        description: `Exit @ ${formatPrice(exitPrice)}`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const closingTrade = trades.find((t) => t.id === closingId) ?? null;

  const closeTitle = `${closingTrade?.symbol ?? ""} · ${
    closingTrade?.direction ?? ""
  }`;

  const closeForm = (
    <div className="space-y-4 px-5 py-5">
      <div className="flex items-center justify-between border border-hair px-3 py-3">
        <span className="spec-label">Entry</span>
        <span className="data text-sm">
          ${closingTrade?.entry_price != null
            ? formatPrice(closingTrade.entry_price)
            : "—"}
        </span>
      </div>
      <div>
        <label htmlFor="exit" className="spec-label mb-2 block">
          Close Price
        </label>
        <input
          id="exit"
          type="number"
          step="any"
          inputMode="decimal"
          value={exitDraft}
          onChange={(e) => setExitDraft(e.target.value)}
          placeholder="0.00"
          autoFocus
          className="field text-lg font-medium"
        />
      </div>
      <div>
        <label htmlFor="exit-time" className="spec-label mb-2 block">
          Close Date / Time
        </label>
        <input
          id="exit-time"
          type="datetime-local"
          value={whenDraft}
          onChange={(e) => setWhenDraft(e.target.value)}
          className="field"
        />
      </div>
    </div>
  );

  return (
    <div className="mb-12">
      <div className="mb-4 flex items-center justify-between">
        <span className="spec-label-strong">Open Positions</span>
        <span className="spec-label">
          {trades.length} open
        </span>
      </div>

      <div className="divide-y divide-hair border border-hair bg-panel">
        {trades.map((trade) => {
          const managedStop = trade.current_stop_price ?? null;
          const stop = managedStop ?? trade.stop_loss_price;
          const count = eventCounts[trade.id!] ?? 0;
          const riskAmount = trade.risk_amount ?? null;
          const riskPct =
            trade.risk_percent != null ? `${trade.risk_percent}%` : null;

          return (
            <div key={trade.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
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
                  <span className="stamp text-be">Open</span>
                </div>
                {count > 0 && (
                  <span className="stamp shrink-0 text-dim">
                    {count} update{count === 1 ? "" : "s"}
                  </span>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-data text-[11px] text-dim">
                <span>
                  Entry{" "}
                  <span className="text-ink">
                    ${formatPrice(trade.entry_price)}
                  </span>
                </span>
                <span>
                  Size <span className="text-ink">{trade.lot_size ?? "—"}</span>
                </span>
                {(riskAmount != null || riskPct) && (
                  <span>
                    Risk{" "}
                    <span className="text-ink">
                      {riskAmount != null
                        ? formatMoney(riskAmount, currency)
                        : riskPct}
                    </span>
                    {riskAmount != null && riskPct && (
                      <span className="ml-1 text-dim/70">({riskPct})</span>
                    )}
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-data text-[11px] text-dim">
                <span>
                  Stop{" "}
                  <span className="text-ink">
                    {stop != null ? `$${formatPrice(stop)}` : "—"}
                  </span>
                  {managedStop != null && (
                    <span className="ml-1 text-dim/70">(live)</span>
                  )}
                </span>
                <span>
                  Time in trade{" "}
                  <span className="text-ink">
                    <TimeInTrade since={trade.entry_time} />
                  </span>
                </span>
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <ManagePosition trade={trade} />
                <button
                  type="button"
                  onClick={() => startClose(trade)}
                  className="btn min-h-10 w-full sm:w-auto sm:px-5"
                >
                  Close Position
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {isMobile ? (
        <Drawer
          open={closingId != null}
          onOpenChange={(open) => {
            if (!open) cancelClose();
          }}
          showSwipeHandle
        >
          <DrawerContent className="border-t border-hair bg-panel text-ink">
            <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
              <span className="spec-label-strong">Close Position</span>
              <DrawerTitle className="display-md mt-1 text-lg text-ink">
                {closeTitle}
              </DrawerTitle>
            </DrawerHeader>
            {closeForm}
            <DrawerFooter className="flex-row gap-2.5 border-t border-hair px-5 py-4">
              <button
                type="button"
                onClick={confirmClose}
                disabled={busy || !exitDraft}
                className="btn btn-primary min-h-12 flex-1 disabled:opacity-40"
              >
                {busy ? "Closing…" : "Confirm"}
              </button>
              <button
                type="button"
                onClick={() => cancelClose()}
                disabled={busy}
                className="btn min-h-12 flex-1 disabled:opacity-40"
              >
                Cancel
              </button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog
          open={closingId != null}
          onOpenChange={(open) => {
            if (!open) cancelClose();
          }}
        >
          <DialogContent className="max-w-md gap-0 border border-hair bg-panel p-0 sm:max-w-md">
            <DialogHeader className="border-b border-hair px-5 py-4 text-left">
              <span className="spec-label-strong">Close Position</span>
              <DialogTitle className="display-md mt-1 text-lg text-ink">
                {closeTitle}
              </DialogTitle>
              <DialogDescription className="sr-only">
                Enter the exit price to close this position
              </DialogDescription>
            </DialogHeader>
            {closeForm}
            <div className="flex justify-end gap-2.5 border-t border-hair px-5 py-4">
              <button
                type="button"
                onClick={() => cancelClose()}
                disabled={busy}
                className="btn min-h-11 disabled:opacity-40 sm:px-6"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmClose}
                disabled={busy || !exitDraft}
                className="btn btn-primary min-h-11 disabled:opacity-40 sm:px-6"
              >
                {busy ? "Closing…" : "Confirm"}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
