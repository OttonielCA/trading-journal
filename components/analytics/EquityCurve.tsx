"use client";

import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { EquityPoint } from "@/lib/analytics";
import { formatTradeDateTime } from "@/lib/dates";
import { currencySymbol } from "@/lib/money";
import ChartTooltip from "./ChartTooltip";
import Readout, { ReadoutItem } from "./Readout";
import { formatR, pnlColor, signedMoney } from "./format";

const W = 1000;
const H = 260;
const PAD = 10;

function axisMoney(n: number, currency?: string | null): string {
  const sign = n < 0 ? "-" : "";
  return `${sign}${currencySymbol(currency)}${Math.abs(
    Math.round(n)
  ).toLocaleString("en-US")}`;
}

export default function EquityCurve({
  points,
  currency,
}: {
  points: EquityPoint[];
  currency?: string | null;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);

  if (points.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-dim">
        No closed trades in this range.
      </p>
    );
  }

  // The account equity the curve starts from (equity minus cumulative P&L).
  const startEquity = points[0].equity - points[0].cumPnl;

  let min = startEquity;
  let max = startEquity;
  for (const p of points) {
    if (p.equity < min) min = p.equity;
    if (p.equity > max) max = p.equity;
    if (p.peak > max) max = p.peak;
  }
  const span = max - min || 1;

  const x = (i: number) =>
    points.length === 1 ? W / 2 : (i / (points.length - 1)) * W;
  const y = (v: number) => PAD + (1 - (v - min) / span) * (H - 2 * PAD);

  const equity = points
    .map((p, i) => `${x(i).toFixed(2)},${y(p.equity).toFixed(2)}`)
    .join(" ");
  const peak = points
    .map((p, i) => `${x(i).toFixed(2)},${y(p.peak).toFixed(2)}`)
    .join(" ");
  const baseY = y(startEquity);
  const area = `0,${baseY.toFixed(2)} ${equity} ${W},${baseY.toFixed(2)}`;

  const activeIndex = pinned ?? hovered;
  const active = activeIndex != null ? points[activeIndex] : null;

  function indexFromClientX(clientX: number): number {
    const el = plotRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const frac = (clientX - rect.left) / rect.width;
    const clamped = Math.min(1, Math.max(0, frac));
    return Math.round(clamped * (points.length - 1));
  }

  function handleMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (pinned != null) return;
    setHovered(indexFromClientX(e.clientX));
  }

  function handleDown(e: ReactPointerEvent<HTMLDivElement>) {
    const idx = indexFromClientX(e.clientX);
    setPinned((prev) => (prev === idx ? null : idx));
    setHovered(idx);
  }

  const showDots = points.length <= 80;

  return (
    <div>
      <div className="flex gap-1">
        {/* value axis */}
        <div className="relative h-56 w-14 shrink-0">
          <span className="spec-label absolute right-0 top-0 -translate-y-1/2 tabular-nums">
            {axisMoney(max, currency)}
          </span>
          <span
            className="spec-label absolute right-0 -translate-y-1/2 tabular-nums"
            style={{ top: `${(baseY / H) * 100}%` }}
          >
            {axisMoney(startEquity, currency)}
          </span>
          <span
            className="spec-label absolute right-0 -translate-y-1/2 tabular-nums"
            style={{ top: "100%" }}
          >
            {axisMoney(min, currency)}
          </span>
        </div>

        {/* plot */}
        <div
          ref={plotRef}
          className="relative h-56 flex-1 cursor-crosshair select-none"
          style={{ touchAction: "pan-y" }}
          onPointerMove={handleMove}
          onPointerDown={handleDown}
          onPointerLeave={() => setHovered(null)}
        >
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="pointer-events-none h-full w-full text-ink"
            role="img"
            aria-label="Account equity curve"
          >
            <line
              x1={0}
              y1={baseY}
              x2={W}
              y2={baseY}
              stroke="var(--hair-strong)"
              strokeWidth={1}
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
            <polygon points={area} fill="currentColor" fillOpacity={0.06} />
            <polyline
              points={peak}
              fill="none"
              stroke="var(--dim)"
              strokeWidth={1}
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
            <polyline
              points={equity}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            {showDots &&
              points.map((p, i) => (
                <circle
                  key={i}
                  cx={x(i)}
                  cy={y(p.equity)}
                  r={i === activeIndex ? 3.5 : 2}
                  fill="currentColor"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            {active && (
              <line
                x1={x(activeIndex!)}
                y1={0}
                x2={x(activeIndex!)}
                y2={H}
                stroke="var(--hair-strong)"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>

          {active && (
            <ChartTooltip
              x={(x(activeIndex!) / W) * 100}
              y={(y(active.equity) / H) * 100}
            >
              <div className="mb-1 flex items-center gap-2">
                <span className="font-semibold">
                  #{active.index} {active.symbol}
                </span>
                <span className="uppercase">{active.direction}</span>
              </div>
              <div className="mb-1.5 text-page/60">
                {formatTradeDateTime(active.ts)}
              </div>
              <Row label="Trade P&L" value={signedMoney(active.pnl, currency)} />
              <Row label="R" value={formatR(active.rMultiple)} />
              <Row label="Equity" value={signedMoney(active.equity, currency)} />
              <Row
                label="Drawdown"
                value={signedMoney(-active.drawdown, currency)}
              />
            </ChartTooltip>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pl-14 font-data text-[10px] uppercase tracking-[0.12em] text-dim">
        <span>
          {formatTradeDateTime(points[0].ts)} →{" "}
          {formatTradeDateTime(points[points.length - 1].ts)}
        </span>
        <span className="hidden sm:inline">
          Peak (dashed) · Equity (solid)
        </span>
      </div>

      <Readout
        label="Point Detail"
        hint={pinned != null ? "Pinned · tap again to release" : "Hover or tap"}
      >
        {active ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <ReadoutItem
              label="Trade"
              value={`#${active.index} ${active.symbol}`}
            />
            <ReadoutItem
              label="P&L"
              value={signedMoney(active.pnl, currency)}
              className={pnlColor(active.pnl)}
            />
            <ReadoutItem label="R" value={formatR(active.rMultiple)} />
            <ReadoutItem
              label="Equity"
              value={signedMoney(active.equity, currency)}
              className={pnlColor(active.equity - startEquity)}
            />
            <ReadoutItem
              label="Drawdown"
              value={signedMoney(-active.drawdown, currency)}
              className={active.drawdown > 0 ? "text-loss" : "text-dim"}
            />
          </div>
        ) : (
          <p className="text-xs text-dim">
            Move across the curve to inspect each trade.
          </p>
        )}
      </Readout>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-page/60">{label}</span>
      <span>{value}</span>
    </div>
  );
}
