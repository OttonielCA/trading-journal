import type { SetupPipeline } from "@/lib/analytics";
import { pct } from "./format";

/**
 * Executed vs planned vs no-entry setups, grouped by setup label. No-entry
 * setups are valid plans the market never triggered; keeping them visible is
 * how the journal starts to define what a "good setup" looks like.
 */
export default function SetupPipelinePanel({
  pipeline,
}: {
  pipeline: SetupPipeline;
}) {
  const { rows, executed, waiting, noEntry } = pipeline;

  return (
    <div>
      <div className="mb-5 grid grid-cols-3 divide-x divide-hair border border-hair">
        {(
          [
            ["Executed", executed],
            ["Waiting", waiting],
            ["No Entry", noEntry],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="p-3 text-center">
            <div className="spec-label">{label}</div>
            <div className="data mt-1 text-xl font-semibold">{value}</div>
          </div>
        ))}
      </div>

      <p className="mb-4 text-xs leading-relaxed text-dim">
        No-entry setups are valid plans that never triggered. Tracking them shows
        which setups you plan but rarely fill — the raw material for defining
        what a good setup looks like.
      </p>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-dim">
          No setups logged yet.
        </p>
      ) : (
        <div className="no-scrollbar overflow-x-auto">
          <table className="w-full min-w-[520px] table-fixed border-collapse text-sm">
            <thead>
              <tr className="border-b border-hair">
                {(
                  [
                    ["Setup", "text-left"],
                    ["Executed", "text-right"],
                    ["Win %", "text-right"],
                    ["Waiting", "text-right"],
                    ["No Entry", "text-right"],
                  ] as const
                ).map(([label, align]) => (
                  <th
                    key={label}
                    className={`spec-label py-3 font-normal ${align}`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.setup}
                  className="border-b border-hair last:border-b-0"
                >
                  <td className="truncate py-3 pr-3 font-heading font-medium tracking-tight">
                    {r.setup}
                  </td>
                  <td className="data py-3 text-right text-dim">
                    {r.executed}
                  </td>
                  <td className="data py-3 text-right">
                    {r.executed > 0 ? pct(r.winRate) : "—"}
                  </td>
                  <td className="data py-3 text-right text-dim">
                    {r.waiting || "—"}
                  </td>
                  <td className="data py-3 text-right text-dim">
                    {r.noEntry || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
