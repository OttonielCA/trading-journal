"use client";

import { useState } from "react";
import { removeTrade } from "@/app/actions";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";

export default function DeleteTradeButton({
  tradeId,
  tradePosition,
}: {
  tradeId: number;
  tradePosition?: number;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const displayNumber = tradePosition ?? tradeId;

  async function handleDelete() {
    setBusy(true);
    try {
      await removeTrade(tradeId);
      setOpen(false);
      toast.success(`Trade #${displayNumber} deleted`);
      router.push("/trades");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-danger min-h-12 w-full sm:w-auto sm:px-8"
      >
        Delete Trade
      </button>

      <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
        <DrawerContent className="border-t border-hair bg-panel text-ink">
          <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
            <span className="spec-label-strong text-loss">Destructive</span>
            <DrawerTitle className="display-md mt-1 text-lg text-ink">
              Delete Trade #{displayNumber}?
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
              onClick={() => setOpen(false)}
              disabled={busy}
              className="btn min-h-12 flex-1 disabled:opacity-40"
            >
              Cancel
            </button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}
