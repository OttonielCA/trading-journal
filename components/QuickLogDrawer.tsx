"use client";

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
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
import TradeForm from "@/components/TradeForm";
import { useIsMobile } from "@/hooks/use-mobile";
import { useDeferredOpen } from "@/hooks/use-deferred-open";
import type { TradePrefill } from "@/lib/personalization";

/**
 * The quick-log trade form as a modal: a bottom sheet on mobile (slides up from
 * the dock) and a centered dialog card on desktop, matching the daily recall
 * sheet and the trade "Add Context" form.
 */
export default function QuickLogDrawer({
  open,
  onOpenChange,
  prefill,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefill?: TradePrefill | null;
}) {
  const isMobile = useIsMobile();
  // Mount closed first so the lazy panel's enter animation plays on first open.
  const drawerOpen = useDeferredOpen(open);
  // Remount the form when the prefill changes so its initial state resets.
  const formKey = prefill ? JSON.stringify(prefill) : "blank";

  const body = (
    <TradeForm
      key={formKey}
      layout="all"
      formId="quick-log"
      prefill={prefill}
      onSaved={() => onOpenChange(false)}
    />
  );

  if (isMobile) {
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

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={drawerOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl gap-0 border border-hair bg-panel p-0 sm:max-w-3xl">
        <DialogHeader className="border-b border-hair px-5 py-4 text-left">
          <span className="spec-label-strong">Quick Log</span>
          <DialogTitle className="display-md mt-1 text-lg text-ink">
            New Entry
          </DialogTitle>
          <DialogDescription className="sr-only">
            Quickly log a new trade
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[70vh] overflow-y-auto px-5 py-5">{body}</div>
      </DialogContent>
    </Dialog>
  );
}
