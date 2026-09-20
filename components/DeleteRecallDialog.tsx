"use client";

import { useState } from "react";
import { toast } from "sonner";
import { deleteDailyRecall } from "@/app/recall-actions";
import { formatDayKey } from "@/lib/dates";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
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

/**
 * Confirms deleting one day's recall. Mobile → bottom sheet, desktop → centered
 * dialog, matching the recall editor. `day` being null keeps it closed.
 */
export default function DeleteRecallDialog({
  day,
  onOpenChange,
}: {
  day: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();
  const [busy, setBusy] = useState(false);
  const open = day != null;

  async function handleDelete() {
    if (!day) return;
    setBusy(true);
    try {
      const result = await deleteDailyRecall(day);
      if (!result.ok) {
        toast.error(result.error ?? "Couldn't delete the recall");
        return;
      }
      toast.success("Recall deleted", { description: formatDayKey(day) });
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  }

  const header = (Tag: "drawer" | "dialog") => {
    const Title = Tag === "drawer" ? DrawerTitle : DialogTitle;
    const Description = Tag === "drawer" ? DrawerDescription : DialogDescription;
    const Header = Tag === "drawer" ? DrawerHeader : DialogHeader;
    return (
      <Header className="border-b border-hair px-5 py-4 text-left">
        <span className="spec-label-strong text-loss">Destructive</span>
        <Title className="display-md mt-1 text-lg text-ink">
          Delete this recall?
        </Title>
        <Description className="mt-1 text-sm text-dim">
          {day
            ? `The recall for ${formatDayKey(day)} will be permanently removed. This cannot be undone.`
            : "This recall will be permanently removed."}
        </Description>
      </Header>
    );
  };

  const buttons = (
    <>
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
    </>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent className="border-t border-hair bg-panel text-ink">
          {header("drawer")}
          <DrawerFooter className="flex-row gap-2.5 px-5 py-4">
            {buttons}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 border border-hair bg-panel p-0 sm:max-w-md">
        {header("dialog")}
        <div className="flex flex-row gap-2.5 px-5 py-4">{buttons}</div>
      </DialogContent>
    </Dialog>
  );
}
