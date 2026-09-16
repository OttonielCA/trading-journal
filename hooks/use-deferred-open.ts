"use client";

import { useEffect, useState } from "react";

/**
 * Delays a controlled `open` flag by one animation frame.
 *
 * Base UI skips a popup's enter transition when it mounts already open (see
 * `useTransitionStatus`'s `animateInitialOpen`), which is exactly what happens
 * to a lazily-loaded drawer the first time its trigger is tapped: the chunk
 * resolves and the popup mounts with `open` already true. Feeding the drawer
 * this deferred value mounts it closed first, so the slide-in always plays —
 * on the first tap and every one after.
 */
export function useDeferredOpen(open: boolean): boolean {
  // Once armed the panel stays mounted and Base UI animates subsequent opens
  // itself, so a single latch is enough.
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => setArmed(true));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  return open && armed;
}
