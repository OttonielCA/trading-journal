"use client";

import { useEffect, useState } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import TradeForm from "@/components/TradeForm";
import { fetchRecentSymbols } from "@/app/actions";
import { useDeferredOpen } from "@/hooks/use-deferred-open";

export default function QuickLogDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [symbols, setSymbols] = useState<string[]>([]);
  // Mount closed first so the lazy drawer's slide-in plays on the first tap.
  const drawerOpen = useDeferredOpen(open);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetchRecentSymbols()
      .then((result) => {
        if (!cancelled) setSymbols(result);
      })
      .catch(() => {
        // Autocomplete is optional — the form still works without it.
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  return (
    <Drawer open={drawerOpen} onOpenChange={onOpenChange} showSwipeHandle>
      <DrawerContent className="border-t border-hair bg-panel text-ink">
        <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
          <span className="spec-label-strong">Quick Log</span>
          <DrawerTitle className="display-md mt-1 text-lg text-ink">
            New Entry
          </DrawerTitle>
          <DrawerDescription className="sr-only">
            Quickly log a new trade
          </DrawerDescription>
        </DrawerHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <TradeForm
            recentSymbols={symbols}
            layout="all"
            formId="quick-log"
            onSaved={() => onOpenChange(false)}
          />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
