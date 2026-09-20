"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { removeTrade } from "@/app/actions";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";

interface DeleteTradeDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tradeId: number;
  /** Human label for the trade, e.g. "#12" or "XAUUSD". */
  label: string;
  /** Called after a successful delete; defaults to redirecting to /history. */
  onDeleted?: () => void;
}

export default function DeleteTradeDrawer({
  open,
  onOpenChange,
  tradeId,
  label,
  onDeleted,
}: DeleteTradeDrawerProps) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    setBusy(true);
    try {
      await removeTrade(tradeId);
      onOpenChange(false);
      toast.success(`Trade ${label} deleted`);
      if (onDeleted) onDeleted();
      else router.push("/history");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
      <DrawerContent className="border-t border-hair bg-panel text-ink">
        <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
          <span className="spec-label-strong text-loss">Destructive</span>
          <DrawerTitle className="display-md mt-1 text-lg text-ink">
            Delete Trade {label}?
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-sm text-dim">
            This action cannot be undone. The trade will be permanently removed
            from your journal.
          </DrawerDescription>
        </DrawerHeader>

        <DrawerFooter className="flex-row gap-2.5 px-5 py-4">
          <button
            type="button"
            onClick={handleDelete}
            disabled={busy}
            className="btn btn-solid-danger min-h-12 flex-1 disabled:opacity-40"
          >
            {busy ? "Deleting…" : "Confirm Delete"}
          </button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={busy}
            className="btn min-h-12 flex-1 disabled:opacity-40"
          >
            Cancel
          </button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
