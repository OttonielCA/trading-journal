"use client";

import { useState } from "react";
import type { Trade } from "@/lib/db";
import { formatPrice } from "@/components/analytics/format";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import TradeEventComposer from "@/components/TradeEventComposer";

function StateStrip({ trade }: { trade: Trade }) {
  const stop = trade.current_stop_price ?? trade.stop_loss_price ?? null;
  const size = trade.current_lot_size ?? trade.lot_size ?? null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-hair px-5 py-3 font-mono text-[11px] text-dim">
      <span>
        Entry{" "}
        <span className="text-ink">${formatPrice(trade.entry_price)}</span>
      </span>
      <span>
        Stop{" "}
        <span className="text-ink">
          {stop != null ? `$${formatPrice(stop)}` : "—"}
        </span>
      </span>
      <span>
        Size <span className="text-ink">{size ?? "—"}</span>
      </span>
    </div>
  );
}

/** "Manage" trigger + sheet for logging a trade's live management. */
export default function ManagePosition({ trade }: { trade: Trade }) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();

  const subtitle = `${trade.symbol} · ${trade.direction}`;
  const body = (
    <div className="px-5 py-5">
      <TradeEventComposer trade={trade} />
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn min-h-10 w-full sm:w-auto sm:px-5"
      >
        Manage
      </button>

      {isMobile ? (
        <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
          <DrawerContent className="border-t border-hair bg-panel text-ink">
            <DrawerHeader className="border-b-0 px-5 pb-3 pt-4 text-left">
              <span className="spec-label-strong">Live Management</span>
              <DrawerTitle className="display-md mt-1 text-lg text-ink">
                {subtitle}
              </DrawerTitle>
            </DrawerHeader>
            <StateStrip trade={trade} />
            <div className="min-h-0 flex-1 overflow-y-auto">{body}</div>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-lg gap-0 border border-hair bg-panel p-0 sm:max-w-lg">
            <DialogHeader className="border-b-0 px-5 pb-3 pt-4 text-left">
              <span className="spec-label-strong">Live Management</span>
              <DialogTitle className="display-md mt-1 text-lg text-ink">
                {subtitle}
              </DialogTitle>
              <DialogDescription className="sr-only">
                Log notes and management actions for this open position
              </DialogDescription>
            </DialogHeader>
            <StateStrip trade={trade} />
            <div className="max-h-[65vh] overflow-y-auto">{body}</div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
