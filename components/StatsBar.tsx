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

const winCls = "text-[#22d3ee]";
const lossCls = "text-[#fb7185]";

function pnlClass(n: number): string {
  return n > 0 ? winCls : n < 0 ? lossCls : "";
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
    <div className="border border-white/15 bg-white/[0.03] px-3.5 py-3">
      <div className="text-[10px] uppercase tracking-wider text-white/50">
        {label}
      </div>
      <div className={`mt-1 text-lg font-semibold tabular-nums ${className}`}>
        {value}
      </div>
      {sub && <div className="mt-0.5 text-xs text-white/40">{sub}</div>}
    </div>
  );
}

export default function StatsBar({ stats, today, mode = "summary" }: StatsBarProps) {
  const totalPnl = stats.total_pnl ?? 0;
  const totalWins = stats.total_wins ?? 0;
  const totalLosses = stats.total_losses ?? 0;
  const breakEvenTrades = stats.break_even_trades ?? 0;

  const winRate =
    stats.total_trades > 0
      ? ((stats.winning_trades / stats.total_trades) * 100).toFixed(1)
      : "0.0";

  const avgWin =
    stats.winning_trades > 0
      ? (totalWins / stats.winning_trades).toFixed(2)
      : "0.00";

  const avgLossAbs =
    stats.losing_trades > 0
      ? Math.abs(totalLosses / stats.losing_trades).toFixed(2)
      : "0.00";

  if (mode === "horizontal") {
    // Fits any phone width — no horizontal scrolling, nothing cut off.
    return (
      <div className="border-y border-white/20 py-4">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          <Metric
            label="Total P&L"
            value={money(totalPnl)}
            className={pnlClass(totalPnl)}
          />
          <Metric
            label="Win Rate"
            value={`${winRate}%`}
            sub={`${stats.winning_trades}/${stats.total_trades} trades · ${breakEvenTrades} BE`}
          />
          <Metric label="Avg Win" value={`$${avgWin}`} className={winCls} />
          <Metric label="Avg Loss" value={`-$${avgLossAbs}`} className={lossCls} />
        </div>
      </div>
    );
  }

  // Summary mode - panel beside the trade form (single-column rows so the
  // 320px desktop sidebar never wraps labels).
  const todayPnl = today?.total_pnl ?? 0;
  const todayTrades = today?.total_trades ?? 0;

  return (
    <div className="border border-white/20 bg-black p-5 sm:p-6">
      <div className="mb-4 text-xs uppercase tracking-wider text-white/60">
        Performance · 30D
      </div>

      {today && todayTrades > 0 && (
        <div className="mb-4 flex items-center justify-between border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <span className="text-[10px] uppercase tracking-wider text-white/50">
            Today
          </span>
          <span className="flex items-baseline gap-2">
            <span className={`text-base font-semibold tabular-nums ${pnlClass(todayPnl)}`}>
              {money(todayPnl)}
            </span>
            <span className="text-xs text-white/40">
              {todayTrades} trade{todayTrades > 1 ? "s" : ""}
            </span>
          </span>
        </div>
      )}

      <div className="flex items-baseline justify-between">
        <span className="text-xs tracking-wider text-white/60">TOTAL P&L</span>
        <span className={`text-2xl font-semibold tabular-nums ${pnlClass(totalPnl)}`}>
          {money(totalPnl)}
        </span>
      </div>

      <div className="mt-4 space-y-2.5 border-t border-white/10 pt-4 text-sm">
        <div className="flex justify-between">
          <span className="text-white/60">Win Rate</span>
          <span className="tabular-nums">
            {winRate}% ({stats.winning_trades}/{stats.total_trades})
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/60">Trades</span>
          <span className="tabular-nums">
            {stats.winning_trades}W · {stats.losing_trades}L · {breakEvenTrades}BE
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/60">Avg Win</span>
          <span className={`tabular-nums ${winCls}`}>${avgWin}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/60">Avg Loss</span>
          <span className={`tabular-nums ${lossCls}`}>-${avgLossAbs}</span>
        </div>
      </div>
    </div>
  );
}
