"use client";

import { useState } from "react";
import type { RBucket } from "@/lib/analytics";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import Readout, { ReadoutItem } from "./Readout";
import { formatR, pct, signedMoney } from "./format";

const ZONE_BAR: Record<RBucket["zone"], string> = {
  loss: "bg-signal",
  be: "bg-steel",
  win: "bg-ink",
};

const ZONE_LABEL: Record<RBucket["zone"], string> = {
  loss: "Loss",
  be: "Break-even",
  win: "Win",
};

function fmt(n: number): string {
  return String(Number(n.toFixed(2)));
}

export default function RDistribution({
  buckets,
  currency,
}: {
  buckets: RBucket[];
  currency?: string | null;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);

  if (buckets.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-dim">
        No trades with an R-multiple in this range.
      </p>
    );
  }

  const total = buckets.reduce((sum, b) => sum + b.count, 0);
  const maxCount = Math.max(...buckets.map((b) => b.count), 1);
  const activeIndex = hovered ?? selected;
  const active = activeIndex != null ? buckets[activeIndex] : null;

  const yTicks = Array.from(
    new Set([0, Math.round(maxCount / 2), maxCount])
  ).filter((v, i, arr) => arr.indexOf(v) === i);

  const zeroIdx = buckets.findIndex((b) => Math.abs(b.min) < 1e-9);
  const thresholdIdx = buckets.findIndex(
    (b) => Math.abs(b.min - 0.5) < 1e-9
  );
  const zeroPct = zeroIdx >= 0 ? (zeroIdx / buckets.length) * 100 : null;
  const thresholdPct =
    thresholdIdx >= 0 ? (thresholdIdx / buckets.length) * 100 : null;

  return (
    <div>
      <div className="relative pl-9">
        <div className="relative flex h-44 items-end gap-0.5 border-b border-hair">
          <div className="pointer-events-none absolute inset-0">
            {yTicks.map((t) => (
              <div
                key={t}
                className="absolute right-0 left-0 border-t border-hair"
                style={{ bottom: `${(t / maxCount) * 100}%` }}
              >
                <span className="spec-label absolute -left-9 -translate-y-1/2 tabular-nums">
                  {t}
                </span>
              </div>
            ))}
          </div>
          {zeroPct != null && (
            <div
              className="pointer-events-none absolute inset-y-0 border-l border-dashed border-hair-strong"
              style={{ left: `${zeroPct}%` }}
            />
          )}
          {thresholdPct != null && (
            <div
              className="pointer-events-none absolute inset-y-0 border-l border-dashed border-ink/50"
              style={{ left: `${thresholdPct}%` }}
            />
          )}

          {buckets.map((b, i) => {
            const heightPct = (b.count / maxCount) * 100;
            const isActive = i === activeIndex;
            return (
              <Tooltip key={i}>
                <TooltipTrigger
                  type="button"
                  onClick={() => setSelected((prev) => (prev === i ? null : i))}
                  onPointerEnter={() => setHovered(i)}
                  onPointerLeave={() => setHovered(null)}
                  onFocus={() => setHovered(i)}
                  onBlur={() => setHovered(null)}
                  aria-label={`${b.label}: ${b.count} trades`}
                  className={`relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end outline-none transition-colors ${
                    isActive ? "bg-ink/5" : ""
                  }`}
                >
                  {b.count > 0 && (
                    <span
                      className="data absolute left-0 right-0 text-center text-[10px] text-dim"
                      style={{ bottom: `calc(${heightPct}% + 3px)` }}
                    >
                      {b.count}
                    </span>
                  )}
                  <span
                    className={`w-3/5 ${ZONE_BAR[b.zone]}`}
                    style={{ height: `${heightPct}%` }}
                  />
                </TooltipTrigger>
                <TooltipContent side="top" className="font-data text-[10px]">
                  <div className="space-y-0.5">
                    <div className="font-semibold">{b.label}</div>
                    <div>
                      {b.count} trades · {pct(total ? b.count / total : 0)}
                    </div>
                    <div>
                      {b.wins}W · {b.losses}L · {b.breakEven}BE
                    </div>
                    <div>Net {signedMoney(b.netPnl, currency)}</div>
                    <div>Avg {formatR(b.avgR)}</div>
                  </div>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        <div className="mt-3 flex gap-0.5">
          {buckets.map((b, i) => (
            <div key={i} className="flex-1 text-center">
              <span className="inline-block font-data text-[8px] text-dim">
                {fmt(b.min)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between pl-0">
          <span className="spec-label">R-multiple</span>
          <span className="spec-label">
            {thresholdPct != null ? "dashed = 0R / 0.5R" : "dashed = 0R"}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge variant="destructive">Loss</Badge>
        <Badge variant="secondary">Break-even</Badge>
        <Badge>Win ≥ 0.5R</Badge>
        <span className="spec-label ml-auto">{total} trades with R</span>
      </div>

      <Readout
        label="Bucket Detail"
        hint={selected != null ? "Tap again to clear" : "Hover or tap a bar"}
      >
        {active ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <ReadoutItem label="Range" value={active.label} />
            <ReadoutItem
              label="Zone"
              value={ZONE_LABEL[active.zone]}
              className={
                active.zone === "loss"
                  ? "text-loss"
                  : active.zone === "win"
                    ? "text-gain"
                    : "text-be"
              }
            />
            <ReadoutItem label="Count" value={`${active.count}`} />
            <ReadoutItem
              label="Win %"
              value={pct(active.count ? active.wins / active.count : 0)}
            />
            <ReadoutItem
              label="Net"
              value={signedMoney(active.netPnl, currency)}
              className={active.netPnl < 0 ? "text-loss" : "text-gain"}
            />
            <ReadoutItem label="Avg R" value={formatR(active.avgR)} />
          </div>
        ) : (
          <p className="text-xs text-dim">
            Each bar is a 0.5R band; height is the number of trades.
          </p>
        )}
      </Readout>
    </div>
  );
}
