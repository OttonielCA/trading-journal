"use client";

import { useState } from "react";
import { SquarePen, Trash2 } from "lucide-react";
import type { DailyRecall } from "@/lib/db";
import { formatDayKey } from "@/lib/dates";
import DeleteRecallDialog from "@/components/DeleteRecallDialog";
import { useRecallSheet } from "@/components/RecallSheetController";

/** The query returns `day` as `YYYY-MM-DD` text; keep only the date part. */
function dayKeyOf(day: DailyRecall["day"]): string {
  return String(day).slice(0, 10);
}

function ListBlock({
  label,
  items,
  tone,
}: {
  label: string;
  items: string[];
  tone?: "gain" | "loss";
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <span className="spec-label-strong">{label}</span>
      <ul className="mt-2 space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-sm leading-relaxed">
            <span
              className={`mt-[0.45rem] h-1 w-1 shrink-0 ${
                tone === "gain"
                  ? "bg-ink"
                  : tone === "loss"
                    ? "bg-signal"
                    : "bg-dim"
              }`}
              aria-hidden
            />
            <span className="min-w-0 flex-1 text-ink">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TextBlock({
  label,
  value,
  dim,
}: {
  label: string;
  value: string;
  dim?: boolean;
}) {
  return (
    <div>
      <span className="spec-label-strong">{label}</span>
      <p
        className={`mt-1.5 whitespace-pre-wrap text-sm leading-relaxed ${
          dim ? "text-dim" : "text-ink"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

/** Chronological history of past daily recalls, newest day first. */
export default function DailyRecallList({
  recalls,
  onEdit,
}: {
  recalls: DailyRecall[];
  /** Opens the recall editor for that day; the card supplies the day key. */
  onEdit: (day: string) => void;
}) {
  const [deleteDay, setDeleteDay] = useState<string | null>(null);
  const { prefetchRecall } = useRecallSheet();
  if (recalls.length === 0) {
    return (
      <div className="border border-hair bg-panel p-12 text-center">
        <span className="spec-label-strong">No recalls on record</span>
        <p className="mt-2 text-sm text-dim">
          Write a daily recall to start your log.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {recalls.map((recall) => {
        const hasBody =
          recall.wins.length > 0 ||
          recall.mistakes.length > 0 ||
          !!recall.tomorrow ||
          !!recall.lesson ||
          !!recall.journal;
        return (
          <article
            key={recall.id ?? recall.day}
            className="border border-hair bg-panel p-5 sm:p-6"
          >
            <header className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hair pb-3">
              <span className="spec-label-strong">
                {formatDayKey(dayKeyOf(recall.day))}
              </span>
              <span className="flex items-center gap-2">
                {recall.emotion && (
                  <span className="stamp text-dim">{recall.emotion}</span>
                )}
                {recall.discipline_grade != null && (
                  <span className="stamp text-ink">
                    {recall.discipline_grade}/5
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onEdit(dayKeyOf(recall.day))}
                  onMouseEnter={() => prefetchRecall(dayKeyOf(recall.day))}
                  onFocus={() => prefetchRecall(dayKeyOf(recall.day))}
                  aria-label={`Edit recall for ${formatDayKey(
                    dayKeyOf(recall.day)
                  )}`}
                  className="btn min-h-8 px-2.5"
                >
                  <SquarePen className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteDay(dayKeyOf(recall.day))}
                  aria-label={`Delete recall for ${formatDayKey(
                    dayKeyOf(recall.day)
                  )}`}
                  className="btn btn-danger min-h-8 px-2.5"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Delete
                </button>
              </span>
            </header>

            {!hasBody ? (
              <p className="text-sm text-dim">Saved without notes.</p>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <ListBlock label="Went well" items={recall.wins} tone="gain" />
                  <ListBlock
                    label="Went wrong"
                    items={recall.mistakes}
                    tone="loss"
                  />
                </div>
                {(recall.tomorrow || recall.lesson || recall.journal) && (
                  <div className="space-y-5 border-t border-hair pt-5">
                    {recall.tomorrow && (
                      <TextBlock
                        label="Do differently tomorrow"
                        value={recall.tomorrow}
                      />
                    )}
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      {recall.lesson && (
                        <TextBlock label="Lesson" value={recall.lesson} />
                      )}
                      {recall.journal && (
                        <TextBlock label="Notes" value={recall.journal} dim />
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </article>
        );
      })}

      <DeleteRecallDialog
        day={deleteDay}
        onOpenChange={(open) => {
          if (!open) setDeleteDay(null);
        }}
      />
    </div>
  );
}
