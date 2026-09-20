"use client";

import { useEffect, useState } from "react";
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
import { useIsMobile } from "@/hooks/use-mobile";
import { useDeferredOpen } from "@/hooks/use-deferred-open";
import { usePresence } from "@/hooks/use-presence";
import DailyRecallForm from "@/components/DailyRecallForm";
import { formatDayKey } from "@/lib/dates";
import {
  fetchRecallEditorData,
  type RecallEditorData,
} from "@/app/recall-actions";

/**
 * Stable key for the form: remounts only when the day's payload actually
 * changes, so a background refresh with identical data preserves any input.
 */
function payloadKey(data: RecallEditorData): string {
  return `${data.day}:${JSON.stringify(data.recall)}:${JSON.stringify(
    data.stats
  )}`;
}

/**
 * Fetches the day's recall + stats on mount. Mounted only while the sheet is
 * open, so every open gets fresh data and a save made elsewhere is always
 * reflected. `initialData`, when the controller has prefetched it, lets the
 * form paint on the first frame while the refresh runs behind it. `day` is the
 * target `YYYY-MM-DD`, or null for today.
 */
function RecallSheetBody({
  day,
  initialData,
  onClose,
}: {
  day: string | null;
  initialData?: RecallEditorData | null;
  onClose: () => void;
}) {
  const [data, setData] = useState<RecallEditorData | null>(
    initialData ?? null
  );
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchRecallEditorData(day)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch(() => {
        // Keep showing prefetched data if we have it; only a cold miss errors.
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [day]);

  if (!data) {
    return (
      <p className="flex min-h-[calc(100dvh-15rem)] items-center justify-center text-sm text-dim sm:min-h-[24rem]">
        {error ? "Couldn't load this recall." : "Loading…"}
      </p>
    );
  }

  return (
    <DailyRecallForm
      key={payloadKey(data)}
      day={data.day}
      initial={data.recall}
      stats={data.stats}
      embedded
      onSaved={onClose}
      onCancel={onClose}
    />
  );
}

/**
 * The daily recall editor as a modal: a bottom sheet on mobile (slides up like
 * the quick-log drawer) and a centered dialog on desktop (overlays the page
 * like the trade "Add Context" form).
 *
 * Today's recall and stats are fetched lazily each time the sheet opens, so it
 * can be triggered from any route (the dock, the nudge, the History page)
 * without the page having to load and pass the data in.
 */
export default function RecallSheet({
  open,
  onOpenChange,
  day = null,
  initialData = null,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Target `YYYY-MM-DD` to edit, or null for today. */
  day?: string | null;
  /** Prefetched editor data for `day`, so the form paints without a flash. */
  initialData?: RecallEditorData | null;
}) {
  const isMobile = useIsMobile();
  // Mount closed first so the lazy drawer's slide-in plays on the first open.
  const sheetOpen = useDeferredOpen(open);
  // Keep the body mounted until the close animation ends, so the panel never
  // slides away empty; it remounts (and refetches) on the next open.
  const { present, handleOpenChangeComplete } = usePresence(open);
  const close = () => onOpenChange(false);
  // Remount the body whenever the target day changes, so it refetches.
  const body = present ? (
    <RecallSheetBody
      key={day ?? "today"}
      day={day}
      initialData={initialData}
      onClose={close}
    />
  ) : null;
  const dateMeta = day ? formatDayKey(day) : null;

  if (isMobile) {
    return (
      <Drawer
        open={sheetOpen}
        onOpenChange={onOpenChange}
        onOpenChangeComplete={handleOpenChangeComplete}
        showSwipeHandle
      >
        <DrawerContent className="border-t border-hair bg-panel text-ink">
          <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
            <span className="spec-label-strong">Recall</span>
            <DrawerTitle className="display-md mt-1 text-lg text-ink">
              Daily Recall
            </DrawerTitle>
            <DrawerDescription className="sr-only">
              Your end-of-day trading reflection
            </DrawerDescription>
            {dateMeta && <span className="spec-label">{dateMeta}</span>}
          </DrawerHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog
      open={sheetOpen}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={handleOpenChangeComplete}
    >
      <DialogContent className="max-w-lg gap-0 border border-hair bg-panel p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-hair px-5 py-4 text-left">
          <span className="spec-label-strong">Recall</span>
          <DialogTitle className="display-md mt-1 text-lg text-ink">
            Daily Recall
          </DialogTitle>
          <DialogDescription className="sr-only">
            Your end-of-day trading reflection
          </DialogDescription>
          {dateMeta && <span className="spec-label">{dateMeta}</span>}
        </DialogHeader>
        <div className="max-h-[65vh] overflow-y-auto px-5 py-5">{body}</div>
      </DialogContent>
    </Dialog>
  );
}
