import { Progress } from "@/components/ui/progress";
import StatsReel, { type StatMetric } from "@/components/StatsReel";
import { accountPnl, accountReturnPct } from "@/lib/balance";
import { formatMoney } from "@/lib/money";

interface Stats {
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  break_even_trades: number;
  total_wins: number;
  total_losses: number;
  avg_win: number;
  avg_loss: number;
  total_pnl: number;
}

interface StatsBarProps {
  stats: Stats;
  today?: Stats | null;
  mode?: "summary" | "horizontal";
  currency?: string | null;
  /** Live current balance (snapshot + P&L settled since). */
  currentBalance?: number | null;
  startingBalance?: number | null;
}

function money(n: number, currency?: string | null): string {
  return formatMoney(n, currency, { sign: true });
}

function pnlClass(n: number): string {
  return n > 0 ? "text-gain" : n < 0 ? "text-loss" : "text-be";
}

function StatRow({
  label,
  value,
  valueClass = "",
}: {
  label: string;
  value: React.ReactNode;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="spec-label">{label}</span>
      <span className={`data text-sm ${valueClass}`}>{value}</span>
    </div>
  );
}

export default function StatsBar({
  stats,
  today,
  mode = "summary",
  currency,
  currentBalance = null,
  startingBalance = null,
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

  const avgWinValue = stats.avg_win ?? 0;
  const avgLossValue = Math.abs(stats.avg_loss ?? 0);

  const profitFactor = totalLosses < 0 ? totalWins / Math.abs(totalLosses) : null;
  const expectancy = stats.total_trades > 0 ? totalPnl / stats.total_trades : 0;
  const payoff = avgLossValue > 0 ? avgWinValue / avgLossValue : null;
  const returnPct = accountReturnPct(startingBalance, currentBalance);
  // The hero is the account's total P&L since the original balance, so it
  // agrees with the account return; the journal's window P&L is shown as a
  // clearly-labeled 30D row instead.
  const account = accountPnl(startingBalance, currentBalance);
  const heroPnl = account ?? totalPnl;
  const heroReturnPct =
    returnPct ??
    (currentBalance != null && currentBalance > 0
      ? totalPnl / currentBalance
      : null);

  if (mode === "horizontal") {
    const metrics: StatMetric[] = [
      {
        key: "total-pnl",
        label: "30D P&L",
        value: money(totalPnl, currency),
        valueClass: pnlClass(totalPnl),
      },
      {
        key: "win-rate",
        label: "Win Rate",
        value: `${winRateLabel}%`,
        sub: `${stats.winning_trades}/${stats.total_trades} · ${breakEvenTrades} BE`,
      },
      {
        key: "avg-win",
        label: "Avg Win",
        value: formatMoney(avgWinValue, currency),
        valueClass: "text-gain",
      },
      {
        key: "avg-loss",
        label: "Avg Loss",
        value: formatMoney(-avgLossValue, currency),
        valueClass: "text-loss",
      },
    ];

    return (
      <>
        <div className="hidden border-y border-hair py-4 sm:block">
          <div className="mb-3">
            <span className="spec-label">Performance</span>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {metrics.map((m) => (
              <div
                key={m.key}
                className="flex h-full flex-col border border-hair bg-panel px-3.5 py-3.5"
              >
                <div className="spec-label">{m.label}</div>
                <div
                  className={`data mt-2 text-xl font-semibold ${
                    m.valueClass ?? ""
                  }`}
                >
                  {m.value}
                </div>
                {m.sub && (
                  <div className="mt-auto pt-2 font-data text-[10px] text-dim">
                    {m.sub}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="sm:hidden">
          <StatsReel metrics={metrics} />
        </div>
      </>
    );
  }

  const todayPnl = today?.total_pnl ?? 0;
  const todayTrades = today?.total_trades ?? 0;

  return (
    <div className="reg-marks flex h-full flex-col border border-hair bg-panel p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between border-b border-hair pb-3">
        <span className="spec-label-strong">Performance</span>
        <span className="spec-label">Account</span>
      </div>

      {today && todayTrades > 0 && (
        <div className="mb-5 flex items-center justify-between border border-hair px-3 py-2.5">
          <span className="spec-label">Today</span>
          <span className="flex items-baseline gap-2">
            <span className={`data text-base font-semibold ${pnlClass(todayPnl)}`}>
              {money(todayPnl, currency)}
            </span>
            <span className="font-data text-[10px] text-dim">
              {todayTrades} trade{todayTrades > 1 ? "s" : ""}
            </span>
          </span>
        </div>
      )}

      <div className="min-w-0">
        <span className="spec-label block">Total P&L</span>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span
            className={`data text-4xl font-semibold tracking-tight ${pnlClass(
              heroPnl
            )}`}
          >
            {money(heroPnl, currency)}
          </span>
          {heroReturnPct != null && (
            <span className={`data text-sm ${pnlClass(heroPnl)}`}>
              {heroReturnPct > 0 ? "+" : ""}
              {(heroReturnPct * 100).toFixed(1)}%
            </span>
          )}
        </div>
        {currentBalance != null && (
          <div className="mt-2 flex items-baseline justify-between gap-3">
            <span className="spec-label">Current Balance</span>
            <span className="data text-sm font-semibold text-ink">
              {formatMoney(currentBalance, currency)}
            </span>
          </div>
        )}
      </div>

      <div className="mt-5">
        <span className="spec-label">30D</span>
        <div className="mb-2 mt-2 flex items-center justify-between">
          <span className="spec-label">Win Rate</span>
          <span className="data text-xs text-ink">{winRateLabel}%</span>
        </div>
        <Progress value={winRate} className="w-full" />
      </div>

      <div className="mt-auto space-y-2.5 border-t border-hair pt-4">
        <StatRow
          label="30D P&L"
          value={money(totalPnl, currency)}
          valueClass={pnlClass(totalPnl)}
        />
        <StatRow
          label="Trades"
          value={`${stats.winning_trades}W · ${stats.losing_trades}L · ${breakEvenTrades}BE`}
        />
        <StatRow
          label="Avg Win"
          value={formatMoney(avgWinValue, currency)}
          valueClass="text-gain"
        />
        <StatRow
          label="Avg Loss"
          value={formatMoney(-avgLossValue, currency)}
          valueClass="text-loss"
        />

        <div className="hidden space-y-2.5 border-t border-hair pt-4 lg:block">
          <StatRow
            label="Profit Factor"
            value={profitFactor == null ? "—" : profitFactor.toFixed(2)}
          />
          <StatRow
            label="Expectancy"
            value={money(expectancy, currency)}
            valueClass={pnlClass(expectancy)}
          />
          <StatRow
            label="Payoff"
            value={payoff == null ? "—" : `${payoff.toFixed(2)}×`}
          />
        </div>
      </div>
    </div>
  );
}
