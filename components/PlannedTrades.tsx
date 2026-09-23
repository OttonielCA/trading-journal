"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Trade } from "@/lib/db";
import { markTradeEntered, cancelPlannedTrade } from "@/app/actions";
import { formatPrice } from "@/components/analytics/format";
import { toast } from "sonner";
import TimeInTrade from "@/components/TimeInTrade";
import DeleteTradeDrawer from "@/components/DeleteTradeDrawer";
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

interface PlannedTradesProps {
  trades: Trade[];
}

/**
 * Setups logged ahead of entry. "Entered" is a one-tap promotion at the planned
 * price; "Cancel" archives the setup as a no-entry record so it still informs
 * the setup pipeline.
 */
export default function PlannedTrades({ trades }: PlannedTradesProps) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const currency = usePersonalization()?.baseCurrency ?? null;
  const [cancelId, setCancelId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Trade | null>(null);
  const [enteringId, setEnteringId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  if (trades.length === 0) return null;

  async function confirmEntered(trade: Trade) {
    if (trade.id == null) return;
    setEnteringId(trade.id);
    try {
      await markTradeEntered(trade.id);
      toast.success("Position entered", {
        description: `${trade.symbol} @ ${formatPrice(trade.entry_price)}`,
      });
      router.refresh();
    } finally {
      setEnteringId(null);
    }
  }

  async function confirmCancel() {
    if (cancelId == null) return;
    const trade = trades.find((t) => t.id === cancelId);
    setBusy(true);
    try {
      await cancelPlannedTrade(cancelId);
      setCancelId(null);
      toast.success("Setup archived as no entry", {
        description: trade?.symbol,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const cancelTrade = trades.find((t) => t.id === cancelId) ?? null;
  const cancelTitle = `${cancelTrade?.symbol ?? ""} · ${
    cancelTrade?.direction ?? ""
  }`;

  function openDelete(trade: Trade | null) {
    if (trade == null) return;
    setCancelId(null);
    setDeleteTarget(trade);
  }

  return (
    <div className="mb-12">
      <div className="mb-4 flex items-center justify-between">
        <span className="spec-label-strong">Planned Setups</span>
        <span className="spec-label">{trades.length} waiting</span>
      </div>

      <div className="divide-y divide-hair border border-hair bg-panel">
        {trades.map((trade) => {
          const stop = trade.stop_loss_price ?? null;
          const target = trade.take_profit_price ?? null;
          const riskAmount = trade.risk_amount ?? null;
          const riskPct =
            trade.risk_percent != null ? `${trade.risk_percent}%` : null;
          const isEntering = enteringId === trade.id;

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
                  <span className="stamp text-dim">Planned</span>
                </div>
                <span className="stamp shrink-0 text-dim">
                  Waiting{" "}
                  <span className="text-ink">
                    <TimeInTrade since={trade.entry_time} />
                  </span>
                </span>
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
                <span>
                  Stop{" "}
                  <span className="text-ink">
                    {stop != null ? `$${formatPrice(stop)}` : "—"}
                  </span>
                </span>
                <span>
                  Target{" "}
                  <span className="text-ink">
                    {target != null ? `$${formatPrice(target)}` : "—"}
                  </span>
                </span>
                {(riskAmount != null || riskPct) && (
                  <span>
                    Risk{" "}
                    <span className="text-ink">
                      {riskAmount != null
                        ? formatMoney(riskAmount, currency)
                        : riskPct}
                    </span>
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void confirmEntered(trade)}
                  disabled={isEntering}
                  className="btn btn-primary min-h-10 w-full disabled:opacity-50 sm:w-auto sm:px-5"
                >
                  {isEntering ? "Entering…" : "Entered"}
                </button>
                <button
                  type="button"
                  onClick={() => trade.id != null && setCancelId(trade.id)}
                  className="btn min-h-10 w-full sm:w-auto sm:px-5"
                >
                  Cancel
                </button>
                <Link
                  href={`/history/${trade.id}/edit`}
                  className="btn min-h-10 w-full sm:w-auto sm:px-5"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(trade)}
                  className="btn btn-danger min-h-10 w-full sm:w-auto sm:px-5"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {isMobile ? (
        <Drawer
          open={cancelId != null}
          onOpenChange={(open) => {
            if (!open) setCancelId(null);
          }}
          showSwipeHandle
        >
          <DrawerContent className="border-t border-hair bg-panel text-ink">
            <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
              <span className="spec-label-strong">Cancel Plan</span>
              <DrawerTitle className="display-md mt-1 text-lg text-ink">
                {cancelTitle}
              </DrawerTitle>
            </DrawerHeader>
            <CancelBody />
            <DrawerFooter className="flex-col gap-2.5 border-t border-hair px-5 py-4">
              <button
                type="button"
                onClick={() => void confirmCancel()}
                disabled={busy}
                className="btn btn-primary min-h-12 w-full disabled:opacity-40"
              >
                {busy ? "Archiving…" : "No Entry"}
              </button>
              <button
                type="button"
                onClick={() => setCancelId(null)}
                disabled={busy}
                className="btn min-h-12 w-full disabled:opacity-40"
              >
                Keep Plan
              </button>
              <button
                type="button"
                onClick={() => openDelete(cancelTrade)}
                disabled={busy}
                className="btn btn-danger min-h-12 w-full disabled:opacity-40"
              >
                Delete Trade
              </button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog
          open={cancelId != null}
          onOpenChange={(open) => {
            if (!open) setCancelId(null);
          }}
        >
          <DialogContent className="max-w-md gap-0 border border-hair bg-panel p-0 sm:max-w-md">
            <DialogHeader className="border-b border-hair px-5 py-4 text-left">
              <span className="spec-label-strong">Cancel Plan</span>
              <DialogTitle className="display-md mt-1 text-lg text-ink">
                {cancelTitle}
              </DialogTitle>
              <DialogDescription className="sr-only">
                Archive this planned setup as a no-entry trade
              </DialogDescription>
            </DialogHeader>
            <CancelBody />
            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-hair px-5 py-4">
              <button
                type="button"
                onClick={() => openDelete(cancelTrade)}
                disabled={busy}
                className="btn btn-danger mr-auto min-h-11 disabled:opacity-40 sm:px-6"
              >
                Delete Trade
              </button>
              <button
                type="button"
                onClick={() => setCancelId(null)}
                disabled={busy}
                className="btn min-h-11 disabled:opacity-40 sm:px-6"
              >
                Keep Plan
              </button>
              <button
                type="button"
                onClick={() => void confirmCancel()}
                disabled={busy}
                className="btn btn-primary min-h-11 disabled:opacity-40 sm:px-6"
              >
                {busy ? "Archiving…" : "No Entry"}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      <DeleteTradeDrawer
        open={deleteTarget != null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        tradeId={deleteTarget?.id ?? 0}
        label={deleteTarget?.symbol ?? ""}
        onDeleted={() => {
          setDeleteTarget(null);
          router.refresh();
        }}
      />
    </div>
  );
}

function CancelBody() {
  return (
    <p className="px-5 py-5 text-sm leading-relaxed text-dim">
      Archive this setup as <span className="text-ink">no entry</span>? It keeps
      the setup in your journal — and in setup analytics — so you can see which
      setups you plan but never fill. Deleting removes it permanently instead.
    </p>
  );
}
