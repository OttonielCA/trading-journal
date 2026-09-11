"use client";

import { useSyncExternalStore } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";

const DATE_FMT = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "2-digit",
  year: "numeric",
});

const TIME_FMT = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

// A tiny external store: one interval shared by every mounted clock, and a
// snapshot that changes once per second. useSyncExternalStore keeps this
// hydration-safe (server snapshot is null) without setState-in-effect.
let current = Date.now();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(callback: () => void) {
  listeners.add(callback);
  if (timer === null) {
    timer = setInterval(() => {
      current = Date.now();
      for (const listener of listeners) listener();
    }, 1000);
  }
  return () => {
    listeners.delete(callback);
    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
}

function getSnapshot() {
  return current;
}

function getServerSnapshot() {
  return null;
}

export default function LocalClock() {
  const now = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (now === null) {
    return (
      <span className="data text-[11px] uppercase tracking-[0.14em] text-dim">
        --:--:--
      </span>
    );
  }

  const date = new Date(now);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "local";

  return (
    <TooltipProvider delay={120}>
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              tabIndex={0}
              className="inline-flex cursor-default items-center gap-2 outline-none"
            />
          }
        >
          <span className="data text-[11px] uppercase tracking-[0.14em] text-ink">
            {DATE_FMT.format(date)}
          </span>
          <Separator
            orientation="vertical"
            className="h-3 self-center bg-hair-strong"
          />
          <span className="data text-[11px] tracking-[0.14em] text-ink">
            {TIME_FMT.format(date).toUpperCase()}
          </span>
        </TooltipTrigger>
        <TooltipContent className="font-mono text-[10px] uppercase tracking-[0.12em]">
          Local time · {timeZone}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
