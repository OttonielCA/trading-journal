"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { Trade } from "@/lib/db";
import {
  BREAKDOWN_DIMENSIONS,
  TIME_RANGES,
  breakdownBy,
  buildEquityCurve,
  calendarDaily,
  computeDrawdown,
  computeKpis,
  computeStreaks,
  disciplineStats,
  filterByRange,
  holdTimeStats,
  rDistribution,
  type BreakdownDimension,
  type TimeRange,
} from "@/lib/analytics";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { compactMoney } from "./format";
import Panel from "./Panel";
import KpiStrip from "./KpiStrip";
import EquityCurve from "./EquityCurve";
import DailyPnlCalendar from "./DailyPnlCalendar";
import RDistribution from "./RDistribution";
import BreakdownTable from "./BreakdownTable";
import DisciplinePanel from "./DisciplinePanel";

const subscribeNoop = () => () => {};

export default function AnalyticsDashboard({ trades }: { trades: Trade[] }) {
  const [range, setRange] = useState<TimeRange>("30D");
  const [dim, setDim] = useState<BreakdownDimension>("symbol");

  // Analytics depend on the viewer's clock and timezone, which don't exist on
  // the server. Gate them behind a client-only signal to avoid hydration
  // mismatches without setting state in an effect.
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const timeZone = mounted
    ? Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
    : "UTC";

  const filtered = useMemo(
    () => filterByRange(trades, range),
    [trades, range]
  );
  const kpis = useMemo(() => computeKpis(filtered), [filtered]);
  const curve = useMemo(() => buildEquityCurve(filtered), [filtered]);
  const drawdown = useMemo(() => computeDrawdown(curve), [curve]);
  const streaks = useMemo(() => computeStreaks(filtered), [filtered]);
  const groups = useMemo(
    () => breakdownBy(filtered, dim, timeZone),
    [filtered, dim, timeZone]
  );
  const calendar = useMemo(
    () => calendarDaily(filtered, timeZone),
    [filtered, timeZone]
  );
  const rdist = useMemo(() => rDistribution(filtered), [filtered]);
  const hold = useMemo(() => holdTimeStats(filtered), [filtered]);
  const discipline = useMemo(() => disciplineStats(filtered), [filtered]);
  const tradesById = useMemo(() => {
    const map = new Map<number, Trade>();
    for (const t of filtered) {
      if (t.id != null) map.set(t.id, t);
    }
    return map;
  }, [filtered]);

  if (!mounted) {
    return (
      <div className="border border-hair bg-panel p-10 text-center">
        <span className="spec-label">Loading analytics…</span>
      </div>
    );
  }

  return (
    <TooltipProvider delay={100}>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Tabs
            value={range}
            onValueChange={(value) => setRange(value as TimeRange)}
          >
            <TabsList variant="line">
              {TIME_RANGES.map((r) => (
                <TabsTrigger
                  key={r}
                  value={r}
                  className="font-mono text-[11px] uppercase tracking-[0.14em]"
                >
                  {r}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.12em] text-dim sm:inline">
            {timeZone}
          </span>
        </div>

        <KpiStrip kpis={kpis} />

        <Panel
          title="Equity Curve"
          meta={`Peak ${compactMoney(drawdown.peakEquity)} · Max DD ${compactMoney(
            drawdown.maxDrawdown
          )}`}
        >
          <EquityCurve points={curve} />
        </Panel>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="R-Multiple Distribution" meta={`${kpis.count} trades`}>
            <RDistribution buckets={rdist} />
          </Panel>
          <Panel title="Discipline & Timing">
            <DisciplinePanel
              discipline={discipline}
              streaks={streaks}
              hold={hold}
            />
          </Panel>
        </div>

        <Panel title="Daily P&L" meta="Local time">
          <DailyPnlCalendar
            key={range}
            cells={calendar}
            tradesById={tradesById}
          />
        </Panel>

        <Panel
          title="Breakdown"
          meta={`Current DD ${compactMoney(drawdown.current)}`}
        >
          <div className="mb-5 flex items-center gap-3">
            <label htmlFor="dimension" className="spec-label">
              Group by
            </label>
            <select
              id="dimension"
              value={dim}
              onChange={(e) => setDim(e.target.value as BreakdownDimension)}
              className="field field-select max-w-56"
            >
              {BREAKDOWN_DIMENSIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <BreakdownTable stats={groups} />
        </Panel>
      </div>
    </TooltipProvider>
  );
}
