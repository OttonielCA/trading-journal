import type {
  DisciplineStats,
  HoldTimeStats,
  ManagementStats,
  Streaks,
} from "@/lib/analytics";
import { formatDuration, pct } from "./format";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-hair py-3 last:border-b-0">
      <span className="spec-label">{label}</span>
      <span className="data text-sm text-ink">{value}</span>
    </div>
  );
}

export default function DisciplinePanel({
  discipline,
  streaks,
  hold,
  management,
}: {
  discipline: DisciplineStats;
  streaks: Streaks;
  hold: HoldTimeStats;
  management?: ManagementStats;
}) {
  const streakValue =
    streaks.currentType === "none" ? (
      <span className="text-dim">—</span>
    ) : (
      <span
        className={streaks.currentType === "win" ? "text-gain" : "text-loss"}
      >
        {streaks.currentStreak} {streaks.currentType}
        {streaks.currentStreak === 1 ? "" : "s"}
      </span>
    );

  return (
    <div>
      <Row label="Plan Followed" value={pct(discipline.planFollowedPct)} />
      <Row label="Trades With Stop" value={pct(discipline.withStopPct)} />
      <Row
        label="Avg Risk"
        value={
          discipline.avgRiskPercent != null
            ? `${discipline.avgRiskPercent.toFixed(2)}%`
            : "—"
        }
      />
      <Row label="Avg Hold" value={formatDuration(hold.avgMs)} />
      <Row
        label="Avg Win Hold"
        value={
          <span className="text-gain">{formatDuration(hold.avgWinMs)}</span>
        }
      />
      <Row
        label="Avg Loss Hold"
        value={
          <span className="text-loss">{formatDuration(hold.avgLossMs)}</span>
        }
      />
      <Row label="Current Streak" value={streakValue} />
      <Row
        label="Best / Worst Streak"
        value={<span>{streaks.longestWin}W / {streaks.longestLoss}L</span>}
      />

      {management && management.total > 0 && (
        <>
          <div className="pt-4">
            <span className="spec-label-strong">Management</span>
          </div>
          <Row label="Managed" value={pct(management.managedPct)} />
          <Row label="Moved to BE" value={pct(management.movedBePct)} />
          <Row label="Partials Taken" value={pct(management.partialPct)} />
          <Row
            label="Avg Events / Trade"
            value={management.avgEvents.toFixed(1)}
          />
        </>
      )}
    </div>
  );
}
