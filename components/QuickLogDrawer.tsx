"use client";

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import TradeForm from "@/components/TradeForm";
import { useDeferredOpen } from "@/hooks/use-deferred-open";
import type { TradePrefill } from "@/lib/personalization";

export default function QuickLogDrawer({
  open,
  onOpenChange,
  prefill,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefill?: TradePrefill | null;
}) {
  // Mount closed first so the lazy drawer's slide-in plays on the first tap.
  const drawerOpen = useDeferredOpen(open);
  // Remount the form when the prefill changes so its initial state resets.
  const formKey = prefill ? JSON.stringify(prefill) : "blank";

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
            key={formKey}
            layout="all"
            formId="quick-log"
            prefill={prefill}
            onSaved={() => onOpenChange(false)}
          />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
