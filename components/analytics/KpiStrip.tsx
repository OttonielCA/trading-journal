import type { Kpis } from "@/lib/analytics";
import {
  formatFactor,
  formatR,
  pnlColor,
  pct,
  signedMoney,
} from "./format";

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
    <div className="border border-hair bg-panel px-3.5 py-3.5">
      <div className="spec-label">{label}</div>
      <div className={`data mt-2 text-xl font-semibold ${className}`}>
        {value}
      </div>
      {sub && <div className="mt-1 font-data text-[10px] text-dim">{sub}</div>}
    </div>
  );
}

export default function KpiStrip({
  kpis,
  currency,
  balance,
  range,
}: {
  kpis: Kpis;
  currency?: string | null;
  /** Live account balance, used for the return-on-balance sub-line. */
  balance?: number | null;
  /** Selected time range, shown on the Net P&L label to scope it. */
  range?: string;
}) {
  const pnlSub =
    balance != null && balance > 0
      ? `${kpis.count} trades · ${pct(kpis.netPnl / balance)} of balance`
      : `${kpis.count} trades`;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <Metric
        label={range ? `Net P&L · ${range}` : "Net P&L"}
        value={signedMoney(kpis.netPnl, currency)}
        className={pnlColor(kpis.netPnl)}
        sub={pnlSub}
      />
      <Metric
        label="Expectancy"
        value={signedMoney(kpis.expectancyUsd, currency)}
        className={pnlColor(kpis.expectancyUsd)}
        sub="per trade"
      />
      <Metric
        label="Profit Factor"
        value={formatFactor(kpis.profitFactor)}
        sub={`${signedMoney(kpis.grossProfit, currency)} / ${signedMoney(
          kpis.grossLoss,
          currency
        )}`}
      />
      <Metric
        label="Win Rate"
        value={pct(kpis.winRate)}
        sub={`${kpis.wins}W · ${kpis.losses}L · ${kpis.breakEven}BE`}
      />
      <Metric
        label="Avg R"
        value={formatR(kpis.avgR)}
        className={pnlColor(kpis.avgR)}
        sub="per trade"
      />
      <Metric
        label="Best / Worst"
        value={signedMoney(kpis.maxWin, currency)}
        className="text-gain"
        sub={signedMoney(kpis.maxLoss, currency)}
      />
    </div>
  );
}
