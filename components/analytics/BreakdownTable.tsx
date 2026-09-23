import type { GroupStat } from "@/lib/analytics";
import { formatR, pnlColor, pct, signedMoney } from "./format";

export default function BreakdownTable({
  stats,
  currency,
}: {
  stats: GroupStat[];
  currency?: string | null;
}) {
  if (stats.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-dim">
        No closed trades in this range.
      </p>
    );
  }

  return (
    <div className="no-scrollbar overflow-x-auto">
      <table className="w-full min-w-[520px] table-fixed border-collapse text-sm">
        <thead>
          <tr className="border-b border-hair">
            {(
              [
                ["Key", "text-left"],
                ["Trades", "text-right"],
                ["Win %", "text-right"],
                ["Net P&L", "text-right"],
                ["Avg", "text-right"],
                ["Avg R", "text-right"],
              ] as const
            ).map(([label, align]) => (
              <th key={label} className={`spec-label py-3 font-normal ${align}`}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {stats.map((s) => (
            <tr key={s.key} className="border-b border-hair last:border-b-0">
              <td className="truncate py-3 pr-3 data font-medium tracking-tight">
                {s.key}
              </td>
              <td className="data py-3 text-right text-dim">{s.count}</td>
              <td className="data py-3 text-right">{pct(s.winRate)}</td>
              <td
                className={`data py-3 text-right font-semibold ${pnlColor(
                  s.netPnl
                )}`}
              >
                {signedMoney(s.netPnl, currency)}
              </td>
              <td className={`data py-3 text-right ${pnlColor(s.expectancy)}`}>
                {signedMoney(s.expectancy, currency)}
              </td>
              <td className={`data py-3 text-right ${pnlColor(s.avgR)}`}>
                {formatR(s.avgR)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
