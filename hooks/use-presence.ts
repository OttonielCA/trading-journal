"use client";

import { useCallback, useState } from "react";

/**
 * Keeps a popup's content mounted for the whole close transition.
 *
 * Base UI keeps the popup element mounted until its exit animation finishes,
 * but caller code that gates children on `open` (or on the record being viewed)
 * unmounts them the moment `open` flips false — so the panel slides away empty
 * and its measured height collapses mid-flight, which reads as a stutter.
 *
 * `present` flips true in the same render that `open` does (a guarded
 * render-phase update, so there is never a frame of empty content), and only
 * clears once `onOpenChangeComplete(false)` reports the exit animation has
 * finished. Clearing then lets the next open remount — and refetch — fresh.
 */
export function usePresence(open: boolean) {
  const [present, setPresent] = useState(open);

  if (open && !present) {
    setPresent(true);
  }

  const handleOpenChangeComplete = useCallback((nextOpen: boolean) => {
    if (!nextOpen) setPresent(false);
  }, []);

  return { present, handleOpenChangeComplete };
}
