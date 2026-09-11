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
      {sub && <div className="mt-1 font-mono text-[10px] text-dim">{sub}</div>}
    </div>
  );
}

export default function KpiStrip({ kpis }: { kpis: Kpis }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <Metric
        label="Net P&L"
        value={signedMoney(kpis.netPnl)}
        className={pnlColor(kpis.netPnl)}
        sub={`${kpis.count} trades`}
      />
      <Metric
        label="Expectancy"
        value={signedMoney(kpis.expectancyUsd)}
        className={pnlColor(kpis.expectancyUsd)}
        sub="per trade"
      />
      <Metric
        label="Profit Factor"
        value={formatFactor(kpis.profitFactor)}
        sub={`${signedMoney(kpis.grossProfit)} / ${signedMoney(
          kpis.grossLoss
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
        value={signedMoney(kpis.maxWin)}
        className="text-gain"
        sub={signedMoney(kpis.maxLoss)}
      />
    </div>
  );
}
