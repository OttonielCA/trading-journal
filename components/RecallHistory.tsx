"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import type { DailyRecall } from "@/lib/db";
import DailyRecallList from "@/components/DailyRecallList";
import { useRecallSheet } from "@/components/RecallSheetController";

/** Matches the server-fetched page of recalls; client filters within it. */
const LIST_LIMIT = 100;

const RANGES = ["7D", "30D", "90D", "ALL"] as const;
type Range = (typeof RANGES)[number];

/**
 * The recall half of the History page: a range-filtered list of past recalls
 * plus a button that opens the recall editor sheet. Filtering is client-side
 * over the fetched page, so switching ranges never round-trips.
 */
export default function RecallHistory({
  recalls,
  hasTodayRecall,
  onNewRecall,
  onEditRecall,
}: {
  recalls: DailyRecall[];
  /** Whether today's recall already exists (drives the button label). */
  hasTodayRecall: boolean;
  /** Opens the editor for today. */
  onNewRecall: () => void;
  /** Opens the editor for a specific past day. */
  onEditRecall: (day: string) => void;
}) {
  const [range, setRange] = useState<Range>("30D");
  const { prefetchRecall } = useRecallSheet();

  const filtered = useMemo(() => {
    // Local-date cutoff, matching how recall `day` keys are formed (never
    // `toISOString`, which would be UTC and can shift the boundary by a day).
    const cutoff = (() => {
      if (range === "ALL") return null;
      const days = range === "7D" ? 7 : range === "30D" ? 30 : 90;
      const d = new Date();
      d.setDate(d.getDate() - days);
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    })();
    const within = cutoff
      ? recalls.filter((r) => String(r.day).slice(0, 10) >= cutoff)
      : recalls;
    return within.slice(0, LIST_LIMIT);
  }, [recalls, range]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <span className="spec-label-strong">Recall History</span>
        <div className="flex items-center gap-2">
          <div className="flex border border-hair">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                data-active={range === r}
                className="min-h-8 border-l border-hair px-3 font-data text-[10px] uppercase tracking-[0.12em] text-dim transition-colors first:border-l-0 data-[active=true]:bg-ink data-[active=true]:font-semibold data-[active=true]:text-page"
              >
                {r}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onNewRecall}
            onMouseEnter={() => prefetchRecall()}
            onFocus={() => prefetchRecall()}
            className="btn min-h-8 px-3"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            {hasTodayRecall ? "Edit Today" : "New Recall"}
          </button>
        </div>
      </div>

      <DailyRecallList recalls={filtered} onEdit={onEditRecall} />
    </div>
  );
}
