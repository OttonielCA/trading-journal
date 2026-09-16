"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Trade } from "@/lib/db";
import { markTradeEntered, cancelPlannedTrade } from "@/app/actions";
import { formatPrice } from "@/components/analytics/format";
import { toast } from "sonner";
import DeleteTradeDrawer from "@/components/DeleteTradeDrawer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Enter / cancel controls for a single planned setup (trade detail page). */
export default function PlannedTradeActions({ trade }: { trade: Trade }) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleEntered() {
    if (trade.id == null) return;
    setBusy(true);
    try {
      await markTradeEntered(trade.id);
      toast.success("Position entered", {
        description: `${trade.symbol} @ ${formatPrice(trade.entry_price)}`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    if (trade.id == null) return;
    setBusy(true);
    try {
      await cancelPlannedTrade(trade.id);
      setConfirmOpen(false);
      toast.success("Setup archived as no entry", {
        description: trade.symbol,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={() => void handleEntered()}
          disabled={busy}
          className="btn btn-primary min-h-11 w-full disabled:opacity-50 sm:w-auto sm:px-6"
        >
          {busy ? "Saving…" : "Mark Entered"}
        </button>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={busy}
          className="btn min-h-11 w-full disabled:opacity-50 sm:w-auto sm:px-6"
        >
          Cancel Plan
        </button>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md gap-0 border border-hair bg-panel p-0 sm:max-w-md">
          <DialogHeader className="border-b border-hair px-5 py-4 text-left">
            <span className="spec-label-strong">Cancel Plan</span>
            <DialogTitle className="display-md mt-1 text-lg text-ink">
              {trade.symbol} · {trade.direction}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Archive this planned setup as a no-entry trade
            </DialogDescription>
          </DialogHeader>
          <p className="px-5 py-5 text-sm leading-relaxed text-dim">
            Archive this setup as <span className="text-ink">no entry</span>? It
            keeps the setup in your journal — and in setup analytics — so you
            can see which setups you plan but never fill. Deleting removes it
            permanently instead.
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-hair px-5 py-4">
            <button
              type="button"
              onClick={() => {
                setConfirmOpen(false);
                setDeleteOpen(true);
              }}
              disabled={busy}
              className="btn btn-danger mr-auto min-h-11 disabled:opacity-40 sm:px-6"
            >
              Delete Trade
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              disabled={busy}
              className="btn min-h-11 disabled:opacity-40 sm:px-6"
            >
              Keep Plan
            </button>
            <button
              type="button"
              onClick={() => void handleCancel()}
              disabled={busy}
              className="btn btn-primary min-h-11 disabled:opacity-40 sm:px-6"
            >
              {busy ? "Archiving…" : "No Entry"}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <DeleteTradeDrawer
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        tradeId={trade.id ?? 0}
        label={trade.symbol}
      />
    </>
  );
}
