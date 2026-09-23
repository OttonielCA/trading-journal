"use client";

import { useEffect, useMemo, useState } from "react";
import type { DayCell } from "@/lib/analytics";
import type { Trade } from "@/lib/db";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  useCarousel,
  type CarouselApi,
} from "@/components/ui/carousel";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Readout, { ReadoutItem } from "./Readout";
import TradeQuickView from "./TradeQuickView";
import {
  compactMoney,
  formatDayLabel,
  formatDayWeekday,
  formatMonthLabel,
  formatR,
  pnlColor,
  pct,
  signedMoney,
} from "./format";

const WEEKDAY_HEADERS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function parseYMD(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function monthFromIndex(idx: number): { y: number; m: number } {
  return { y: Math.floor(idx / 12), m: ((idx % 12) + 12) % 12 };
}

function Summary({
  label,
  value,
  sub,
  className = "",
}: {
  label: string;
  value: string;
  sub?: string;
  className?: string;
}) {
  return (
    <div className="border border-hair bg-panel px-3 py-2.5">
      <div className="spec-label">{label}</div>
      <div className={`data mt-1 text-base font-semibold ${className}`}>
        {value}
      </div>
      {sub && <div className="mt-0.5 font-data text-[9px] text-dim">{sub}</div>}
    </div>
  );
}

function CarouselToolbar({
  label,
  initialIndex,
}: {
  label: string;
  initialIndex: number;
}) {
  const { api, scrollPrev, scrollNext, canScrollPrev, canScrollNext } =
    useCarousel();

  const arrow =
    "flex h-9 w-9 shrink-0 items-center justify-center border border-hair text-dim transition-colors hover:border-hair-strong hover:text-ink active:scale-95 disabled:opacity-40";

  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <span className="spec-label-strong">{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => api?.scrollTo(initialIndex)}
          className="chip min-h-9 px-2.5 active:scale-[0.97]"
        >
          This Month
        </button>
        <button
          type="button"
          onClick={scrollPrev}
          disabled={!canScrollPrev}
          aria-label="Previous month"
          className={arrow}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={scrollNext}
          disabled={!canScrollNext}
          aria-label="Next month"
          className={arrow}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default function DailyPnlCalendar({
  cells,
  tradesById,
  currency,
}: {
  cells: DayCell[];
  tradesById: Map<number, Trade>;
  currency?: string | null;
}) {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const todayKey = `${today.getFullYear()}-${pad(
    today.getMonth() + 1
  )}-${pad(today.getDate())}`;
  const currentMonthIndex = today.getFullYear() * 12 + today.getMonth();

  const monthWindow = useMemo(() => {
    let firstIdx = currentMonthIndex;
    if (cells.length > 0) {
      const earliest = parseYMD(cells[0].date);
      firstIdx = earliest.getFullYear() * 12 + earliest.getMonth();
    }
    // Only reach back if there were trades in an earlier month; otherwise the
    // current month is the first slide and backward navigation is disabled.
    const start =
      firstIdx < currentMonthIndex ? firstIdx : currentMonthIndex;
    const end = currentMonthIndex + 1;
    const idxs: number[] = [];
    for (let i = start; i <= end; i++) idxs.push(i);
    return { idxs, initialIndex: currentMonthIndex - start };
  }, [cells, currentMonthIndex]);

  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [api, setApi] = useState<CarouselApi>();
  const [activeIndex, setActiveIndex] = useState(monthWindow.initialIndex);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setActiveIndex(api.selectedScrollSnap());
    api.on("select", onSelect);
    api.on("reInit", onSelect);
    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  if (cells.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-dim">
        No closed trades in this range.
      </p>
    );
  }

  const byDate = new Map(cells.map((c) => [c.date, c]));
  let maxAbs = 0;
  for (const c of cells) {
    const a = Math.abs(c.pnl);
    if (a > maxAbs) maxAbs = a;
  }

  const activeDate = hovered ?? selected;
  const active = activeDate ? byDate.get(activeDate) ?? null : null;

  const total = cells.reduce((sum, c) => sum + c.pnl, 0);
  const green = cells.filter((c) => c.pnl > 0).length;
  const red = cells.filter((c) => c.pnl < 0).length;
  const best = cells.reduce((a, c) => (c.pnl > a.pnl ? c : a), cells[0]);
  const worst = cells.reduce((a, c) => (c.pnl < a.pnl ? c : a), cells[0]);

  const activeIdx =
    monthWindow.idxs[activeIndex] ?? monthWindow.idxs[monthWindow.initialIndex];
  const activeLabel = formatMonthLabel(
    monthFromIndex(activeIdx).y,
    monthFromIndex(activeIdx).m
  );

  function renderDay(y: number, m: number, d: number) {
    const date = `${y}-${pad(m + 1)}-${pad(d)}`;
    const cell = byDate.get(date);
    const isFuture = date > todayKey;

    if (isFuture && !cell) {
      return <div key={date} className="h-14 border border-hair/20" aria-hidden />;
    }

    if (!cell) {
      return (
        <div key={date} className="relative h-14 border border-hair/40 bg-panel">
          <span className="absolute left-1.5 top-1 font-data text-[9px] text-dim">
            {d}
          </span>
        </div>
      );
    }

    const intensity = maxAbs > 0 ? Math.abs(cell.pnl) / maxAbs : 0;
    const isSelected = selected === date;

    return (
      <Tooltip key={date}>
        <TooltipTrigger
          type="button"
          onClick={() => setSelected((prev) => (prev === date ? null : date))}
          onPointerEnter={() => setHovered(date)}
          onPointerLeave={() => setHovered(null)}
          onFocus={() => setHovered(date)}
          onBlur={() => setHovered(null)}
          className={`@container relative h-14 overflow-hidden border bg-panel text-left outline-none transition-colors ${
            isSelected ? "border-ink" : "border-hair hover:border-hair-strong"
          }`}
        >
          <span className="absolute left-1.5 top-1 font-data text-[9px] text-dim">
            {d}
          </span>
          <span
            className={`data absolute bottom-1 left-1 right-1 whitespace-nowrap text-[min(8px,18cqw)] font-semibold leading-none ${
              cell.pnl < 0 ? "text-loss" : "text-ink"
            }`}
          >
            {compactMoney(cell.pnl, currency)}
          </span>
          <span className="absolute inset-x-0 bottom-0 h-[3px] bg-ink/10">
            <span
              className={`block h-full ${cell.pnl < 0 ? "bg-signal" : "bg-ink"}`}
              style={{ width: `${intensity * 100}%` }}
            />
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" className="font-data text-[10px]">
          <div className="space-y-0.5">
            <div className="font-semibold">
              {formatDayWeekday(date)} · {formatDayLabel(date)}
            </div>
            <div>
              Net {signedMoney(cell.pnl, currency)} · {cell.count} trade
              {cell.count === 1 ? "" : "s"}
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    );
  }

  function renderMonth(idx: number) {
    const { y, m } = monthFromIndex(idx);
    const firstDow = (new Date(y, m, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    return (
      <div className="border border-hair bg-panel p-3">
        <div className="mb-2 spec-label-strong">{formatMonthLabel(y, m)}</div>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAY_HEADERS.map((h) => (
            <div key={h} className="spec-label text-center">
              {h}
            </div>
          ))}
          {Array.from({ length: firstDow }).map((_, i) => (
            <div key={`blank-${i}`} aria-hidden />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) =>
            renderDay(y, m, i + 1)
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Summary
          label="Net P&L"
          value={signedMoney(total, currency)}
          className={pnlColor(total)}
        />
        <Summary label="Green Days" value={`${green}`} sub={`${red} red`} />
        <Summary
          label="Daily Win"
          value={pct(green / Math.max(1, cells.length))}
          sub={`${cells.length} active days`}
        />
        <Summary
          label="Avg Day"
          value={signedMoney(total / Math.max(1, cells.length), currency)}
          className={pnlColor(total)}
        />
        <Summary
          label="Best Day"
          value={signedMoney(best.pnl, currency)}
          sub={formatDayLabel(best.date)}
          className="text-gain"
        />
        <Summary
          label="Worst Day"
          value={signedMoney(worst.pnl, currency)}
          sub={formatDayLabel(worst.date)}
          className="text-loss"
        />
      </div>

      <Carousel
        key={`month-${monthWindow.initialIndex}-${monthWindow.idxs.length}`}
        opts={{
          align: "center",
          startIndex: monthWindow.initialIndex,
          duration: 25,
          slidesToScroll: 1,
        }}
        setApi={setApi}
        className="w-full"
      >
        <CarouselToolbar
          label={activeLabel}
          initialIndex={monthWindow.initialIndex}
        />
        <CarouselContent className="items-stretch">
          {monthWindow.idxs.map((idx) => (
            <CarouselItem
              key={idx}
              className="basis-full sm:basis-1/2 lg:basis-1/3"
            >
              {renderMonth(idx)}
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Badge variant="destructive">Loss day</Badge>
        <Badge variant="secondary">Flat</Badge>
        <Badge>Gain day</Badge>
        <span className="spec-label ml-auto">
          Swipe or use arrows · Bar length = day size · Tap a day for detail
        </span>
      </div>

      <Readout
        label="Day Detail"
        hint={selected != null ? "Tap again to clear" : "Hover or tap a day"}
      >
        {active ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <ReadoutItem
                label="Date"
                value={`${formatDayWeekday(active.date)} · ${formatDayLabel(
                  active.date
                )}`}
              />
              <ReadoutItem
                label="Net"
                value={signedMoney(active.pnl, currency)}
                className={pnlColor(active.pnl)}
              />
              <ReadoutItem label="Trades" value={`${active.count}`} />
            </div>
            <div className="divide-y divide-hair overflow-hidden border border-hair">
              {active.trades.map((t, i) => {
                const clickable = t.id != null;
                const inner = (
                  <>
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate data font-medium tracking-tight">
                        {t.symbol}
                      </span>
                      <span
                        className={`stamp shrink-0 ${
                          t.direction === "long" ? "text-gain" : "text-loss"
                        }`}
                      >
                        {t.direction}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-4">
                      <span className={`data text-xs ${pnlColor(t.pnl)}`}>
                        {signedMoney(t.pnl, currency)}
                      </span>
                      <span className="data text-xs text-dim">
                        {formatR(t.rMultiple)}
                      </span>
                      {clickable && (
                        <span
                          className="font-data text-[11px] text-dim"
                          aria-hidden
                        >
                          ↗
                        </span>
                      )}
                    </span>
                  </>
                );
                return clickable ? (
                  <button
                    key={`${t.id ?? i}`}
                    type="button"
                    onClick={() => {
                      setPreviewId(t.id!);
                      setPreviewOpen(true);
                    }}
                    className="flex w-full min-w-0 items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-ink/5 active:bg-ink/5"
                  >
                    {inner}
                  </button>
                ) : (
                  <div
                    key={`${t.id ?? i}`}
                    className="flex min-w-0 items-center justify-between gap-3 px-3 py-2.5"
                  >
                    {inner}
                  </div>
                );
              })}
            </div>
            <p className="font-data text-[10px] uppercase tracking-[0.12em] text-dim">
              Tap a trade for a quick view
            </p>
          </div>
        ) : (
          <p className="text-xs text-dim">
            Pick a day to see its P&L and trades.
          </p>
        )}
      </Readout>

      <TradeQuickView
        trade={previewId != null ? tradesById.get(previewId) : undefined}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
      />
    </div>
  );
}
