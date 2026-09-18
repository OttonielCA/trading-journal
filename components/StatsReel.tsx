"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { cn } from "cn";

export interface StatMetric {
  key: string;
  label: string;
  value: string;
  valueClass?: string;
  sub?: string;
}

const AUTOPLAY_DELAY = 2000;
const SLIDE_DURATION = 750;
const FLIP_DURATION = 650;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

function MetricCard({ metric }: { metric: StatMetric }) {
  return (
    <div className="flex h-full w-full flex-col border border-hair bg-panel px-3.5 py-3.5">
      <div className="spec-label">{metric.label}</div>
      <div
        className={cn(
          "data mt-2 text-xl font-semibold",
          metric.valueClass
        )}
      >
        {metric.value}
      </div>
      {metric.sub && (
        <div className="mt-auto pt-2 font-data text-[10px] text-dim">
          {metric.sub}
        </div>
      )}
    </div>
  );
}

export default function StatsReel({ metrics }: { metrics: StatMetric[] }) {
  const [expanded, setExpanded] = useState(false);
  const [order, setOrder] = useState(() => metrics.map((_, i) => i));

  const trackRef = useRef<HTMLDivElement>(null);
  const slideAnimRef = useRef<Animation | null>(null);
  const resetAnimRef = useRef<Animation | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expandedRef = useRef(false);
  const reduceMotionRef = useRef(false);
  const flipRef = useRef<DOMRect[] | null>(null);
  const scheduleAdvanceRef = useRef<() => void>(() => {});

  useEffect(() => {
    expandedRef.current = expanded;
  }, [expanded]);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleAdvance = useCallback(() => {
    clearTimer();
    if (expandedRef.current || reduceMotionRef.current) return;

    timerRef.current = setTimeout(() => {
      const track = trackRef.current;
      if (!track || expandedRef.current) return;

      const firstSlide = track.firstElementChild as HTMLElement | null;
      const step = firstSlide ? firstSlide.getBoundingClientRect().width : 0;
      if (step <= 0) {
        scheduleAdvanceRef.current();
        return;
      }

      resetAnimRef.current?.cancel();
      resetAnimRef.current = null;

      const anim = track.animate(
        [
          { transform: "translateX(0)" },
          { transform: `translateX(${-step}px)` },
        ],
        { duration: SLIDE_DURATION, easing: EASE, fill: "forwards" }
      );
      slideAnimRef.current = anim;
      anim.onfinish = () => {
        if (expandedRef.current) return;
        resetAnimRef.current = anim;
        setOrder((o) => (o.length > 1 ? [...o.slice(1), o[0]] : o));
      };
    }, AUTOPLAY_DELAY);
  }, [clearTimer]);

  useEffect(() => {
    scheduleAdvanceRef.current = scheduleAdvance;
  }, [scheduleAdvance]);

  useLayoutEffect(() => {
    if (!resetAnimRef.current) return;
    const anim = resetAnimRef.current;
    resetAnimRef.current = null;
    anim.cancel();
    slideAnimRef.current = null;
    scheduleAdvance();
  }, [order, scheduleAdvance]);

  useEffect(() => {
    reduceMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    scheduleAdvance();
    return () => {
      clearTimer();
      slideAnimRef.current?.cancel();
      resetAnimRef.current?.cancel();
    };
  }, [scheduleAdvance, clearTimer]);

  useEffect(() => {
    if (expanded) {
      clearTimer();
      slideAnimRef.current?.cancel();
      slideAnimRef.current = null;
      resetAnimRef.current?.cancel();
      resetAnimRef.current = null;
    } else {
      scheduleAdvance();
    }
  }, [expanded, scheduleAdvance, clearTimer]);

  const toggle = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    flipRef.current = Array.from(track.children).map((el) =>
      el.getBoundingClientRect()
    );

    clearTimer();
    slideAnimRef.current?.cancel();
    slideAnimRef.current = null;
    resetAnimRef.current?.cancel();
    resetAnimRef.current = null;

    setExpanded((e) => !e);
  }, [clearTimer]);

  useLayoutEffect(() => {
    const first = flipRef.current;
    flipRef.current = null;
    if (!first || !trackRef.current || reduceMotionRef.current) return;

    const slides = Array.from(trackRef.current.children) as HTMLElement[];
    slides.forEach((el, i) => {
      const f = first[i];
      if (!f) return;
      const last = el.getBoundingClientRect();
      const dx = f.left - last.left;
      const dy = f.top - last.top;
      const sx = last.width ? f.width / last.width : 1;
      const sy = last.height ? f.height / last.height : 1;
      if (
        Math.abs(dx) < 0.5 &&
        Math.abs(dy) < 0.5 &&
        Math.abs(sx - 1) < 0.01 &&
        Math.abs(sy - 1) < 0.01
      )
        return;

      el.animate(
        [
          {
            transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
            transformOrigin: "top left",
          },
          {
            transform: "translate(0, 0) scale(1, 1)",
            transformOrigin: "top left",
          },
        ],
        { duration: FLIP_DURATION, easing: EASE }
      );
    });
  }, [expanded]);

  return (
    <div className="border-y border-hair py-4">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-label={expanded ? "Collapse stats" : "Expand stats"}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
        className="group block w-full cursor-pointer select-none outline-none"
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="spec-label">Performance</span>
          <span className="flex items-center gap-1.5 font-data text-[10px] uppercase tracking-[0.12em] text-dim transition-colors group-hover:text-ink">
            {expanded ? (
              <>
                Collapse <Minimize2 className="h-3 w-3" strokeWidth={1.75} />
              </>
            ) : (
              <>
                Tap to expand <Maximize2 className="h-3 w-3" strokeWidth={1.75} />
              </>
            )}
          </span>
        </div>

        <div className={expanded ? "overflow-visible" : "overflow-hidden"}>
          <div
            ref={trackRef}
            className={cn(
              expanded
                ? "grid grid-cols-2 gap-3 sm:grid-cols-4"
                : "flex flex-nowrap"
            )}
          >
            {order.map((idx) => {
              const metric = metrics[idx];
              return (
                <div
                  key={metric.key}
                  className={cn(
                    "min-w-0",
                    expanded
                      ? ""
                      : "shrink-0 basis-[78%] pr-3 sm:basis-[46%] lg:basis-[30%]"
                  )}
                >
                  <MetricCard metric={metric} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
