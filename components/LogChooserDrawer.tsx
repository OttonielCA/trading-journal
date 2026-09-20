"use client";

import { useEffect } from "react";
import { BookOpen, List } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useDeferredOpen } from "@/hooks/use-deferred-open";
import { useRecallSheet } from "@/components/RecallSheetController";

/**
 * The dock's center FAB opens this chooser instead of jumping straight to the
 * trade form: logging a trade and writing the daily recall are both
 * end-of-day actions, so the tap asks which one. Lazy-loaded from
 * `BottomNav`, so the drawer chunk stays out of the initial bundle.
 */
export default function LogChooserDrawer({
  open,
  onOpenChange,
  onPickTrade,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Opens the quick-log trade drawer; the chooser closes itself first. */
  onPickTrade: () => void;
}) {
  const drawerOpen = useDeferredOpen(open);
  const { openRecall, prefetchRecall } = useRecallSheet();

  // The chooser is the mobile path into the recall; warm today's data while the
  // user decides so picking it opens fully formed.
  useEffect(() => {
    if (open) prefetchRecall();
  }, [open, prefetchRecall]);

  function pickTrade() {
    onOpenChange(false);
    onPickTrade();
  }

  function pickRecall() {
    onOpenChange(false);
    // Defer until the chooser has closed, so its drawer's focus/scroll trap
    // doesn't immediately dismiss the recall sheet opening on top of it.
    requestAnimationFrame(() => openRecall());
  }

  const optionBase =
    "btn flex min-h-12 w-full items-center justify-start gap-3 px-4 text-left";

  return (
    <Drawer open={drawerOpen} onOpenChange={onOpenChange} showSwipeHandle>
      <DrawerContent className="border-t border-hair bg-panel text-ink">
        <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
          <span className="spec-label-strong">Log</span>
          <DrawerTitle className="display-md mt-1 text-lg text-ink">
            What are you logging?
          </DrawerTitle>
          <DrawerDescription className="sr-only">
            Choose between logging a trade or the daily recall
          </DrawerDescription>
        </DrawerHeader>

        <div className="space-y-2 px-5 py-5">
          <button type="button" onClick={pickTrade} className={optionBase}>
            <List className="h-4 w-4" strokeWidth={1.5} />
            Trade
          </button>
          <button type="button" onClick={pickRecall} className={optionBase}>
            <BookOpen className="h-4 w-4" strokeWidth={1.5} />
            Daily Recall
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
