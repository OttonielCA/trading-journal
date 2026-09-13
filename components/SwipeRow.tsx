"use client";

import {
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

const DIRECTION_SLOP = 8;
const OPEN_RATIO = 0.4;
const FLING_VELOCITY = -0.4;

interface SwipeRowProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pixel width of the action rail revealed on the right. */
  railWidth?: number;
  actions: ReactNode;
  children: ReactNode;
}

interface DragState {
  startX: number;
  startY: number;
  startOffset: number;
  startTime: number;
  axis: "x" | "y" | null;
}

/**
 * Drag-to-reveal row. A left swipe exposes `actions` behind the content; the
 * parent owns `open` so only one row is open at a time. Horizontal intent is
 * detected before capturing, so vertical page scrolling is untouched, and a
 * completed drag suppresses the click so it can't trigger row navigation.
 */
export default function SwipeRow({
  open,
  onOpenChange,
  railWidth = 128,
  actions,
  children,
}: SwipeRowProps) {
  const [drag, setDrag] = useState<number | null>(null);
  const pointer = useRef<DragState | null>(null);
  const moved = useRef(false);

  const restingOffset = open ? -railWidth : 0;
  const offset = drag ?? restingOffset;

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    pointer.current = {
      startX: e.clientX,
      startY: e.clientY,
      startOffset: open ? -railWidth : 0,
      startTime: performance.now(),
      axis: null,
    };
    moved.current = false;
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const p = pointer.current;
    if (!p) return;
    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;

    if (p.axis === null) {
      if (Math.abs(dx) < DIRECTION_SLOP && Math.abs(dy) < DIRECTION_SLOP) {
        return;
      }
      if (Math.abs(dx) > Math.abs(dy)) {
        p.axis = "x";
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Pointer capture unavailable — pointermove still drives the drag.
        }
      } else {
        p.axis = "y";
        return;
      }
    }
    if (p.axis !== "x") return;

    moved.current = true;
    setDrag(Math.min(0, Math.max(-railWidth, p.startOffset + dx)));
  }

  function handlePointerEnd(e: ReactPointerEvent<HTMLDivElement>) {
    const p = pointer.current;
    pointer.current = null;
    if (!p || p.axis !== "x") {
      setDrag(null);
      return;
    }
    const current = drag ?? (open ? -railWidth : 0);
    const elapsed = Math.max(1, performance.now() - p.startTime);
    const velocity = (e.clientX - p.startX) / elapsed;
    const shouldOpen = current < -railWidth * OPEN_RATIO || velocity < FLING_VELOCITY;
    setDrag(null);
    onOpenChange(shouldOpen);
  }

  function handleClickCapture(e: ReactMouseEvent<HTMLDivElement>) {
    // A completed drag must not also count as a tap on the row.
    if (moved.current) {
      moved.current = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // Tapping an already-open row closes it instead of navigating.
    if (open) {
      e.preventDefault();
      e.stopPropagation();
      onOpenChange(false);
    }
  }

  return (
    <div
      className="relative overflow-hidden"
      style={{ touchAction: "pan-y", overscrollBehaviorX: "contain" }}
    >
      <div
        className="absolute inset-y-0 right-0 flex"
        style={{ width: railWidth }}
        aria-hidden={!open}
      >
        {actions}
      </div>

      <div
        className={`relative select-none bg-page ${
          drag == null ? "transition-transform duration-200 ease-out" : ""
        }`}
        style={{ transform: `translateX(${offset}px)` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onClickCapture={handleClickCapture}
      >
        {children}
      </div>
    </div>
  );
}
