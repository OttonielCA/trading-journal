import { Progress } from "@/components/ui/progress";

interface Stats {
  total_trades: number;
  winning_trades: number;
  total_wins: number;
  total_losses: number;
  break_even_trades: number;
  losing_trades: number;
  total_pnl: number;
}

interface StatsBarProps {
  stats: Stats;
  today?: Stats | null;
  mode?: "summary" | "horizontal";
}

function money(n: number): string {
  const sign = n > 0 ? "+" : n < 0 ? "-" : "";
  return `${sign}$${Math.abs(n).toFixed(2)}`;
}

function pnlClass(n: number): string {
  return n > 0 ? "text-gain" : n < 0 ? "text-loss" : "text-be";
}

function Metric({
  label,
  value,
  className = "",
  sub,
}: {
  label: string;
  value: string;
  className?: string;
  sub?: string;
}) {
  return (
    <div className="min-w-[46%] shrink-0 border border-hair bg-panel px-3.5 py-3.5 sm:min-w-0 sm:shrink-0">
      <div className="spec-label">{label}</div>
      <div className={`data mt-2 text-xl font-semibold ${className}`}>
        {value}
      </div>
      {sub && <div className="mt-1 font-mono text-[10px] text-dim">{sub}</div>}
    </div>
  );
}

export default function StatsBar({
  stats,
  today,
  mode = "summary",
}: StatsBarProps) {
  const totalPnl = stats.total_pnl ?? 0;
  const totalWins = stats.total_wins ?? 0;
  const totalLosses = stats.total_losses ?? 0;
  const breakEvenTrades = stats.break_even_trades ?? 0;

  const winRate =
    stats.total_trades > 0
      ? (stats.winning_trades / stats.total_trades) * 100
      : 0;
  const winRateLabel = winRate.toFixed(1);

  const avgWin =
    stats.winning_trades > 0
      ? (totalWins / stats.winning_trades).toFixed(2)
      : "0.00";

  const avgLossAbs =
    stats.losing_trades > 0
      ? Math.abs(totalLosses / stats.losing_trades).toFixed(2)
      : "0.00";

  if (mode === "horizontal") {
    return (
      <div className="border-y border-hair py-4">
        <div className="no-scrollbar flex gap-3 overflow-x-auto sm:grid sm:grid-cols-4">
          <Metric
            label="Total P&L"
            value={money(totalPnl)}
            className={pnlClass(totalPnl)}
          />
          <Metric
            label="Win Rate"
            value={`${winRateLabel}%`}
            sub={`${stats.winning_trades}/${stats.total_trades} · ${breakEvenTrades} BE`}
          />
          <Metric label="Avg Win" value={`$${avgWin}`} className="text-gain" />
          <Metric
            label="Avg Loss"
            value={`-$${avgLossAbs}`}
            className="text-loss"
          />
        </div>
      </div>
    );
  }

  const todayPnl = today?.total_pnl ?? 0;
  const todayTrades = today?.total_trades ?? 0;

  return (
    <div className="reg-marks border border-hair bg-panel p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between border-b border-hair pb-3">
        <span className="spec-label-strong">Performance</span>
        <span className="spec-label">30D</span>
      </div>

      {today && todayTrades > 0 && (
        <div className="mb-5 flex items-center justify-between border border-hair px-3 py-2.5">
          <span className="spec-label">Today</span>
          <span className="flex items-baseline gap-2">
            <span className={`data text-base font-semibold ${pnlClass(todayPnl)}`}>
              {money(todayPnl)}
            </span>
            <span className="font-mono text-[10px] text-dim">
              {todayTrades} trade{todayTrades > 1 ? "s" : ""}
            </span>
          </span>
        </div>
      )}

      <div className="flex items-baseline justify-between gap-3">
        <span className="spec-label">Total P&L</span>
        <span
          className={`font-heading text-4xl font-extrabold tracking-tight tabular-nums ${pnlClass(
            totalPnl
          )}`}
        >
          {money(totalPnl)}
        </span>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="spec-label">Win Rate</span>
          <span className="data text-xs text-ink">{winRateLabel}%</span>
        </div>
        <Progress value={winRate} className="w-full" />
      </div>

      <div className="mt-5 space-y-2.5 border-t border-hair pt-4">
        <div className="flex items-center justify-between">
          <span className="spec-label">Trades</span>
          <span className="data text-sm">
            {stats.winning_trades}W · {stats.losing_trades}L · {breakEvenTrades}BE
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="spec-label">Avg Win</span>
          <span className="data text-sm text-gain">${avgWin}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="spec-label">Avg Loss</span>
          <span className="data text-sm text-loss">-${avgLossAbs}</span>
        </div>
      </div>
    </div>
  );
}
