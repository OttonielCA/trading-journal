"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { ManagementFlags, PipelineTrade, Trade } from "@/lib/db";
import { managementStyle, type ManagementStyle } from "@/lib/events";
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
  managementStats,
  rDistribution,
  setupPipeline,
  type BreakdownDimension,
  type TimeRange,
} from "@/lib/analytics";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { accountPnl, accountReturnPct, liveBalance, pnlAfter } from "@/lib/balance";
import { formatMoney } from "@/lib/money";
import { compactMoney, pct, pnlColor, signedMoney } from "./format";
import Panel from "./Panel";
import KpiStrip from "./KpiStrip";
import EquityCurve from "./EquityCurve";
import DailyPnlCalendar from "./DailyPnlCalendar";
import RDistribution from "./RDistribution";
import BreakdownTable from "./BreakdownTable";
import DisciplinePanel from "./DisciplinePanel";
import SetupPipelinePanel from "./SetupPipelinePanel";

const subscribeNoop = () => () => {};

export default function AnalyticsDashboard({
  trades,
  managementFlags,
  pipelineTrades,
  currency,
  startingBalance,
  currentBalance,
  balanceAsOf,
}: {
  trades: Trade[];
  managementFlags: ManagementFlags[];
  pipelineTrades: PipelineTrade[];
  currency: string | null;
  startingBalance: number | null;
  /** Current balance snapshot; live balance adds P&L settled after it. */
  currentBalance: number | null;
  balanceAsOf: number | null;
}) {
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
  const managementByTrade = useMemo(() => {
    const map = new Map<number, ManagementStyle>();
    for (const f of managementFlags) map.set(f.trade_id, managementStyle(f));
    return map;
  }, [managementFlags]);
  const kpis = useMemo(() => computeKpis(filtered), [filtered]);
  // Live account balance: snapshot + realized P&L settled after it. All trades
  // are loaded here, so no extra query is needed.
  const live = useMemo(
    () =>
      liveBalance(
        startingBalance,
        currentBalance,
        pnlAfter(trades, balanceAsOf)
      ),
    [startingBalance, currentBalance, trades, balanceAsOf]
  );
  const accountReturn = useMemo(
    () => accountReturnPct(startingBalance, live),
    [startingBalance, live]
  );
  const accountTotal = useMemo(
    () => accountPnl(startingBalance, live),
    [startingBalance, live]
  );
  // Rebase the curve on the account balance so peak/drawdown are real figures.
  const curve = useMemo(
    () =>
      buildEquityCurve(filtered, live != null ? live - kpis.netPnl : 0),
    [filtered, live, kpis.netPnl]
  );
  const drawdown = useMemo(() => computeDrawdown(curve), [curve]);
  const streaks = useMemo(() => computeStreaks(filtered), [filtered]);
  const groups = useMemo(
    () => breakdownBy(filtered, dim, timeZone, managementByTrade),
    [filtered, dim, timeZone, managementByTrade]
  );
  const calendar = useMemo(
    () => calendarDaily(filtered, timeZone),
    [filtered, timeZone]
  );
  const rdist = useMemo(() => rDistribution(filtered), [filtered]);
  const pipeline = useMemo(
    () => setupPipeline(trades, pipelineTrades),
    [trades, pipelineTrades]
  );
  const hold = useMemo(() => holdTimeStats(filtered), [filtered]);
  const discipline = useMemo(() => disciplineStats(filtered), [filtered]);
  const management = useMemo(() => {
    const ids = new Set(
      filtered.map((t) => t.id).filter((id): id is number => id != null)
    );
    return managementStats(
      managementFlags.filter((f) => ids.has(f.trade_id))
    );
  }, [filtered, managementFlags]);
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
                  className="font-data text-[11px] uppercase tracking-[0.14em]"
                >
                  {r}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <span className="hidden font-data text-[10px] uppercase tracking-[0.12em] text-dim sm:inline">
            {timeZone}
          </span>
        </div>

        {live != null && (
          <div className="reg-marks border border-hair bg-panel px-5 py-4">
            <div className="mb-3 flex items-center justify-between border-b border-hair pb-3">
              <span className="spec-label-strong">Account</span>
              <span className="spec-label">Since inception</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="spec-label">Total P&L</div>
                <div
                  className={`data mt-2 text-2xl font-semibold ${pnlColor(
                    accountTotal
                  )}`}
                >
                  {accountTotal != null
                    ? signedMoney(accountTotal, currency)
                    : "—"}
                </div>
                {accountReturn != null && (
                  <div
                    className={`data mt-1 text-sm ${pnlColor(accountReturn)}`}
                  >
                    {accountReturn > 0 ? "+" : ""}
                    {pct(accountReturn)}
                  </div>
                )}
              </div>
              <div>
                <div className="spec-label">Current Balance</div>
                <div className="data mt-2 text-2xl font-semibold text-ink">
                  {formatMoney(live, currency)}
                </div>
              </div>
            </div>
          </div>
        )}

        <KpiStrip
          kpis={kpis}
          currency={currency}
          balance={live}
          range={range}
        />

        <Panel
          title="Equity Curve"
          meta={`Peak ${compactMoney(
            drawdown.peakEquity,
            currency
          )} · Max DD ${compactMoney(drawdown.maxDrawdown, currency)}`}
        >
          <EquityCurve points={curve} currency={currency} />
        </Panel>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="R-Multiple Distribution" meta={`${kpis.count} trades`}>
            <RDistribution buckets={rdist} currency={currency} />
          </Panel>
          <Panel title="Discipline & Timing">
            <DisciplinePanel
              discipline={discipline}
              streaks={streaks}
              hold={hold}
              management={management}
            />
          </Panel>
        </div>

        <Panel title="Daily P&L" meta="Local time">
          <DailyPnlCalendar
            key={range}
            cells={calendar}
            tradesById={tradesById}
            currency={currency}
          />
        </Panel>

        <Panel
          title="Breakdown"
          meta={`Current DD ${compactMoney(drawdown.current, currency)}`}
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
          <BreakdownTable stats={groups} currency={currency} />
        </Panel>

        <Panel title="Setup Pipeline" meta="All time">
          <SetupPipelinePanel pipeline={pipeline} />
        </Panel>
      </div>
    </TooltipProvider>
  );
}
