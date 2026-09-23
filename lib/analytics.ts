import type { ManagementFlags, PipelineTrade, Trade } from "./db";
import { getTradeOutcome, WIN_THRESHOLD_R } from "./trade-status";
import {
  MANAGEMENT_STYLES,
  managementStyleLabel,
  type ManagementStyle,
} from "./events";

/**
 * Pure analytics over a user's closed trades. No I/O: callers pass in the
 * trades and (where needed) the viewer's IANA timezone so daily/hourly
 * buckets reflect local time. All P&L is assumed to be one currency.
 */

export type BreakdownDimension =
  | "symbol"
  | "direction"
  | "setup_type"
  | "session"
  | "timeframe"
  | "emotional_state"
  | "followed_plan"
  | "management"
  | "weekday"
  | "hour";

export const BREAKDOWN_DIMENSIONS: {
  value: BreakdownDimension;
  label: string;
}[] = [
  { value: "symbol", label: "Symbol" },
  { value: "setup_type", label: "Setup" },
  { value: "session", label: "Session" },
  { value: "timeframe", label: "Timeframe" },
  { value: "emotional_state", label: "Emotion" },
  { value: "followed_plan", label: "Plan" },
  { value: "management", label: "Management" },
  { value: "direction", label: "Direction" },
  { value: "weekday", label: "Day" },
  { value: "hour", label: "Hour" },
];

export type TimeRange = "1D" | "7D" | "30D" | "90D" | "YTD" | "ALL";

export const TIME_RANGES: TimeRange[] = [
  "1D",
  "7D",
  "30D",
  "90D",
  "YTD",
  "ALL",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export interface Kpis {
  count: number;
  wins: number;
  losses: number;
  breakEven: number;
  netPnl: number;
  grossProfit: number;
  grossLoss: number;
  profitFactor: number | null;
  winRate: number;
  avgWin: number;
  avgLoss: number;
  expectancyUsd: number;
  avgR: number | null;
  maxWin: number;
  maxLoss: number;
}

export interface EquityPoint {
  ts: number;
  cumPnl: number;
  /** Account equity: the curve's starting balance plus cumulative P&L. */
  equity: number;
  peak: number;
  drawdown: number;
  index: number;
  pnl: number;
  symbol: string;
  direction: "long" | "short";
  rMultiple: number | null;
  tradeId: number | null;
}

export interface DrawdownInfo {
  maxDrawdown: number;
  current: number;
  peakEquity: number;
}

export interface Streaks {
  currentType: "win" | "loss" | "none";
  currentStreak: number;
  longestWin: number;
  longestLoss: number;
}

export interface GroupStat {
  key: string;
  count: number;
  wins: number;
  losses: number;
  breakEven: number;
  netPnl: number;
  winRate: number;
  expectancy: number;
  avgR: number | null;
}

export interface DayTradeSummary {
  id: number | null;
  symbol: string;
  direction: "long" | "short";
  pnl: number;
  rMultiple: number | null;
}

export interface DayCell {
  date: string;
  pnl: number;
  count: number;
  trades: DayTradeSummary[];
}

export type RBucketZone = "loss" | "be" | "win";

export interface RBucket {
  label: string;
  min: number;
  max: number;
  zone: RBucketZone;
  count: number;
  wins: number;
  losses: number;
  breakEven: number;
  netPnl: number;
  avgR: number | null;
}

export interface HoldTimeStats {
  avgMs: number | null;
  avgWinMs: number | null;
  avgLossMs: number | null;
}

export interface DisciplineStats {
  withStopPct: number;
  withRiskPct: number;
  planFollowedPct: number;
  avgRiskPercent: number | null;
}

export interface ManagementStats {
  total: number;
  managedPct: number;
  movedBePct: number;
  partialPct: number;
  avgEvents: number;
}

/** Aggregate live-management behavior across closed trades. */
export function managementStats(flags: ManagementFlags[]): ManagementStats {
  const total = flags.length;
  if (total === 0) {
    return {
      total: 0,
      managedPct: 0,
      movedBePct: 0,
      partialPct: 0,
      avgEvents: 0,
    };
  }

  let managed = 0;
  let movedBe = 0;
  let partial = 0;
  let events = 0;
  for (const f of flags) {
    if (f.partial || f.trailed || f.moved_be) managed++;
    if (f.moved_be) movedBe++;
    if (f.partial) partial++;
    events += f.event_count;
  }

  return {
    total,
    managedPct: managed / total,
    movedBePct: movedBe / total,
    partialPct: partial / total,
    avgEvents: events / total,
  };
}

function closedTrades(trades: Trade[]): Trade[] {
  return trades.filter((t) => t.pnl != null);
}

function eventTime(t: Trade): number {
  return t.exit_time ?? t.entry_time;
}

function sortAsc(trades: Trade[]): Trade[] {
  return [...trades].sort((a, b) => eventTime(a) - eventTime(b));
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  let sum = 0;
  for (const v of values) sum += v;
  return sum / values.length;
}

/** Unix-seconds cutoff for a range, or null for ALL. YTD/1D use local boundaries. */
export function rangeCutoff(
  range: TimeRange,
  now: Date = new Date()
): number | null {
  if (range === "ALL") return null;
  if (range === "1D") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return Math.floor(start.getTime() / 1000);
  }
  if (range === "YTD") {
    const start = new Date(now);
    start.setMonth(0, 1);
    start.setHours(0, 0, 0, 0);
    return Math.floor(start.getTime() / 1000);
  }
  const days = range === "7D" ? 7 : range === "30D" ? 30 : 90;
  return Math.floor(now.getTime() / 1000) - days * 24 * 60 * 60;
}

export function filterByRange(
  trades: Trade[],
  range: TimeRange,
  now: Date = new Date()
): Trade[] {
  const cutoff = rangeCutoff(range, now);
  if (cutoff == null) return trades;
  return trades.filter((t) => eventTime(t) >= cutoff);
}

export function computeKpis(trades: Trade[]): Kpis {
  const closed = closedTrades(trades);
  const count = closed.length;

  let wins = 0;
  let losses = 0;
  let breakEven = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let winSum = 0;
  let lossSum = 0;
  let winCount = 0;
  let lossCount = 0;
  let maxWin = 0;
  let maxLoss = 0;
  const rs: number[] = [];

  for (const t of closed) {
    const pnl = t.pnl as number;
    const outcome = getTradeOutcome(t);
    if (outcome === "win") wins++;
    else if (outcome === "loss") losses++;
    else breakEven++;

    if (pnl > 0) {
      grossProfit += pnl;
      winSum += pnl;
      winCount++;
    } else if (pnl < 0) {
      grossLoss += pnl;
      lossSum += Math.abs(pnl);
      lossCount++;
    }
    if (pnl > maxWin) maxWin = pnl;
    if (pnl < maxLoss) maxLoss = pnl;
    if (t.r_multiple != null) rs.push(t.r_multiple);
  }

  const netPnl = grossProfit + grossLoss;

  return {
    count,
    wins,
    losses,
    breakEven,
    netPnl,
    grossProfit,
    grossLoss,
    profitFactor:
      grossLoss < 0 ? grossProfit / Math.abs(grossLoss) : null,
    winRate: count > 0 ? wins / count : 0,
    avgWin: winCount > 0 ? winSum / winCount : 0,
    avgLoss: lossCount > 0 ? -lossSum / lossCount : 0,
    expectancyUsd: count > 0 ? netPnl / count : 0,
    avgR: mean(rs),
    maxWin,
    maxLoss,
  };
}

/**
 * Builds the account equity curve. `startEquity` is the balance the curve
 * begins from (the live balance minus this period's P&L), so drawdown and peak
 * are real account figures rather than P&L deltas from zero.
 */
export function buildEquityCurve(
  trades: Trade[],
  startEquity = 0
): EquityPoint[] {
  const sorted = sortAsc(closedTrades(trades));
  const points: EquityPoint[] = [];
  let cum = 0;
  let peak = startEquity;
  sorted.forEach((t, i) => {
    const pnl = t.pnl as number;
    cum += pnl;
    const equity = startEquity + cum;
    if (equity > peak) peak = equity;
    points.push({
      ts: eventTime(t),
      cumPnl: cum,
      equity,
      peak,
      drawdown: peak - equity,
      index: i + 1,
      pnl,
      symbol: t.symbol,
      direction: t.direction,
      rMultiple: t.r_multiple ?? null,
      tradeId: t.id ?? null,
    });
  });
  return points;
}

export function computeDrawdown(curve: EquityPoint[]): DrawdownInfo {
  let maxDrawdown = 0;
  let peakEquity = 0;
  for (const p of curve) {
    if (p.peak > peakEquity) peakEquity = p.peak;
    if (p.drawdown > maxDrawdown) maxDrawdown = p.drawdown;
  }
  const last = curve[curve.length - 1];
  return {
    maxDrawdown,
    current: last ? last.drawdown : 0,
    peakEquity,
  };
}

export function computeStreaks(trades: Trade[]): Streaks {
  const sorted = sortAsc(closedTrades(trades));
  let longestWin = 0;
  let longestLoss = 0;
  let runWin = 0;
  let runLoss = 0;

  for (const t of sorted) {
    const outcome = getTradeOutcome(t);
    if (outcome === "win") {
      runWin++;
      runLoss = 0;
    } else if (outcome === "loss") {
      runLoss++;
      runWin = 0;
    } else {
      runWin = 0;
      runLoss = 0;
    }
    if (runWin > longestWin) longestWin = runWin;
    if (runLoss > longestLoss) longestLoss = runLoss;
  }

  const last = sorted[sorted.length - 1];
  const lastOutcome = last ? getTradeOutcome(last) : "break_even";
  return {
    currentType:
      lastOutcome === "win" ? "win" : lastOutcome === "loss" ? "loss" : "none",
    currentStreak:
      lastOutcome === "win" ? runWin : lastOutcome === "loss" ? runLoss : 0,
    longestWin,
    longestLoss,
  };
}

function zonedParts(
  ts: number,
  timeZone: string
): { weekday: number; hour: number; date: string } {
  const date = new Date(ts * 1000);
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = fmt.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekdayLabel = get("weekday");
  const hourRaw = parseInt(get("hour"), 10);
  const dateKey = `${get("year")}-${get("month")}-${get("day")}`;
  return {
    weekday: Math.max(0, WEEKDAYS.indexOf(weekdayLabel)),
    hour: Number.isFinite(hourRaw) ? hourRaw % 24 : 0,
    date: dateKey,
  };
}

const WEEKDAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function dimensionKey(
  t: Trade,
  dim: BreakdownDimension,
  timeZone: string,
  management?: Map<number, ManagementStyle>
): string {
  switch (dim) {
    case "symbol":
      return t.symbol;
    case "direction":
      return t.direction === "long" ? "Long" : "Short";
    case "setup_type":
      return t.setup_type || "Untagged";
    case "session":
      return t.session || "Untagged";
    case "timeframe":
      return t.timeframe || "Untagged";
    case "emotional_state":
      return t.emotional_state || "Untagged";
    case "followed_plan":
      return t.followed_plan === 0 ? "Broken" : "Followed";
    case "management": {
      const style = t.id != null ? management?.get(t.id) : undefined;
      return managementStyleLabel(style ?? "none");
    }
    case "weekday":
      return WEEKDAYS[zonedParts(eventTime(t), timeZone).weekday];
    case "hour": {
      const h = zonedParts(eventTime(t), timeZone).hour;
      return `${String(h).padStart(2, "0")}:00`;
    }
  }
}

export function breakdownBy(
  trades: Trade[],
  dim: BreakdownDimension,
  timeZone: string,
  management?: Map<number, ManagementStyle>
): GroupStat[] {
  const map = new Map<
    string,
    {
      count: number;
      wins: number;
      losses: number;
      breakEven: number;
      netPnl: number;
      rs: number[];
    }
  >();

  for (const t of closedTrades(trades)) {
    const key = dimensionKey(t, dim, timeZone, management);
    let bucket = map.get(key);
    if (!bucket) {
      bucket = {
        count: 0,
        wins: 0,
        losses: 0,
        breakEven: 0,
        netPnl: 0,
        rs: [],
      };
      map.set(key, bucket);
    }
    const outcome = getTradeOutcome(t);
    bucket.count++;
    if (outcome === "win") bucket.wins++;
    else if (outcome === "loss") bucket.losses++;
    else bucket.breakEven++;
    bucket.netPnl += t.pnl as number;
    if (t.r_multiple != null) bucket.rs.push(t.r_multiple);
  }

  const stats: GroupStat[] = [];
  for (const [key, b] of map) {
    stats.push({
      key,
      count: b.count,
      wins: b.wins,
      losses: b.losses,
      breakEven: b.breakEven,
      netPnl: b.netPnl,
      winRate: b.count > 0 ? b.wins / b.count : 0,
      expectancy: b.count > 0 ? b.netPnl / b.count : 0,
      avgR: mean(b.rs),
    });
  }

  if (dim === "management") {
    const order = MANAGEMENT_STYLES.map((s) => s.label);
    return stats.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  }
  if (dim === "weekday") {
    return stats.sort(
      (a, b) =>
        WEEKDAY_ORDER.indexOf(a.key) - WEEKDAY_ORDER.indexOf(b.key)
    );
  }
  if (dim === "hour") {
    return stats.sort((a, b) => a.key.localeCompare(b.key));
  }
  return stats.sort((a, b) => b.netPnl - a.netPnl);
}

export function calendarDaily(
  trades: Trade[],
  timeZone: string
): DayCell[] {
  const map = new Map<string, DayCell>();
  for (const t of closedTrades(trades)) {
    const key = zonedParts(eventTime(t), timeZone).date;
    let cell = map.get(key);
    if (!cell) {
      cell = { date: key, pnl: 0, count: 0, trades: [] };
      map.set(key, cell);
    }
    cell.pnl += t.pnl as number;
    cell.count++;
    cell.trades.push({
      id: t.id ?? null,
      symbol: t.symbol,
      direction: t.direction,
      pnl: t.pnl as number,
      rMultiple: t.r_multiple ?? null,
    });
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function formatRBoundary(n: number): string {
  return String(Number(n.toFixed(2)));
}

/**
 * Histogram of R-multiples into uniform-width bins (adaptive step so wide
 * ranges stay readable). Each bin carries its own aggregates so a tooltip can
 * explain the bar without re-scanning trades.
 */
export function rDistribution(trades: Trade[]): RBucket[] {
  const entries: {
    r: number;
    outcome: ReturnType<typeof getTradeOutcome>;
    pnl: number;
  }[] = [];
  for (const t of closedTrades(trades)) {
    if (t.r_multiple == null) continue;
    entries.push({
      r: t.r_multiple,
      outcome: getTradeOutcome(t),
      pnl: t.pnl as number,
    });
  }
  if (entries.length === 0) return [];

  let lo = Infinity;
  let hi = -Infinity;
  for (const e of entries) {
    if (e.r < lo) lo = e.r;
    if (e.r > hi) hi = e.r;
  }

  let step = 0.5;
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  while ((hi - lo) / step > 14) step *= 2;
  if (hi <= lo) hi = lo + step;

  const binCount = Math.round((hi - lo) / step);
  const bins: {
    min: number;
    max: number;
    count: number;
    wins: number;
    losses: number;
    breakEven: number;
    netPnl: number;
    rs: number[];
  }[] = [];

  for (let i = 0; i < binCount; i++) {
    bins.push({
      min: lo + i * step,
      max: lo + (i + 1) * step,
      count: 0,
      wins: 0,
      losses: 0,
      breakEven: 0,
      netPnl: 0,
      rs: [],
    });
  }

  for (const e of entries) {
    let idx = Math.floor((e.r - lo) / step);
    if (idx < 0) idx = 0;
    if (idx >= binCount) idx = binCount - 1;
    const b = bins[idx];
    b.count++;
    b.netPnl += e.pnl;
    b.rs.push(e.r);
    if (e.outcome === "win") b.wins++;
    else if (e.outcome === "loss") b.losses++;
    else b.breakEven++;
  }

  return bins.map((b) => ({
    label: `${formatRBoundary(b.min)} to ${formatRBoundary(b.max)}R`,
    min: b.min,
    max: b.max,
    zone:
      b.max <= 0 ? "loss" : b.min >= WIN_THRESHOLD_R ? "win" : "be",
    count: b.count,
    wins: b.wins,
    losses: b.losses,
    breakEven: b.breakEven,
    netPnl: b.netPnl,
    avgR: mean(b.rs),
  }));
}

export function holdTimeStats(trades: Trade[]): HoldTimeStats {
  const all: number[] = [];
  const wins: number[] = [];
  const losses: number[] = [];
  for (const t of trades) {
    if (t.pnl == null || t.exit_time == null) continue;
    const ms = (t.exit_time - t.entry_time) * 1000;
    if (ms < 0) continue;
    all.push(ms);
    const outcome = getTradeOutcome(t);
    if (outcome === "win") wins.push(ms);
    else if (outcome === "loss") losses.push(ms);
  }
  return { avgMs: mean(all), avgWinMs: mean(wins), avgLossMs: mean(losses) };
}

export function disciplineStats(trades: Trade[]): DisciplineStats {
  const closed = closedTrades(trades);
  const total = closed.length;
  if (total === 0) {
    return {
      withStopPct: 0,
      withRiskPct: 0,
      planFollowedPct: 0,
      avgRiskPercent: null,
    };
  }

  let withStop = 0;
  let withRisk = 0;
  let followed = 0;
  const risks: number[] = [];

  for (const t of closed) {
    if (t.stop_loss_price != null) withStop++;
    if (t.risk_percent != null) {
      withRisk++;
      risks.push(t.risk_percent);
    }
    if (t.followed_plan !== 0) followed++;
  }

  return {
    withStopPct: withStop / total,
    withRiskPct: withRisk / total,
    planFollowedPct: followed / total,
    avgRiskPercent: mean(risks),
  };
}

export interface SetupPipelineRow {
  setup: string;
  /** Entered + closed trades with this setup label. */
  executed: number;
  wins: number;
  winRate: number;
  /** Planned setups still waiting for entry. */
  waiting: number;
  /** Setups archived without a fill. */
  noEntry: number;
}

export interface SetupPipeline {
  waiting: number;
  noEntry: number;
  executed: number;
  rows: SetupPipelineRow[];
}

/**
 * Cross-references executed trades with planned / no-entry setups by setup
 * label. This is the seed of "what does a good setup look like": a setup the
 * trader keeps planning but rarely fills shows up as high noEntry vs low
 * executed, while a setup with a strong win rate earns its keep.
 */
export function setupPipeline(
  closed: Trade[],
  pending: PipelineTrade[]
): SetupPipeline {
  const map = new Map<string, SetupPipelineRow>();
  const keyOf = (setup?: string | null) =>
    setup && setup.trim() ? setup.trim() : "Unlabeled";
  const row = (key: string): SetupPipelineRow => {
    let r = map.get(key);
    if (!r) {
      r = { setup: key, executed: 0, wins: 0, winRate: 0, waiting: 0, noEntry: 0 };
      map.set(key, r);
    }
    return r;
  };

  const closedRows = closedTrades(closed);
  for (const t of closedRows) {
    const r = row(keyOf(t.setup_type));
    r.executed++;
    if (getTradeOutcome(t) === "win") r.wins++;
  }
  for (const t of pending) {
    const r = row(keyOf(t.setup_type));
    if (t.status === "planned") r.waiting++;
    else if (t.status === "not_entered") r.noEntry++;
  }

  const rows = [...map.values()].map((r) => ({
    ...r,
    winRate: r.executed > 0 ? r.wins / r.executed : 0,
  }));
  rows.sort(
    (a, b) =>
      b.executed + b.noEntry + b.waiting - (a.executed + a.noEntry + a.waiting)
  );

  return {
    waiting: pending.filter((t) => t.status === "planned").length,
    noEntry: pending.filter((t) => t.status === "not_entered").length,
    executed: closedRows.length,
    rows,
  };
}
