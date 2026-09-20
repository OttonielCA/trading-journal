"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import SubmitButton from "@/components/SubmitButton";
import { saveDailyRecall } from "@/app/recall-actions";
import { formatDayKey } from "@/lib/dates";
import { EMOTIONS } from "@/lib/options";
import type { DailyRecall } from "@/lib/db";

/** Day's realized performance, shown above the reflection for context. */
export interface RecallDayStats {
  total_pnl: number;
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  break_even_trades: number;
}

const GRADES = [1, 2, 3, 4, 5] as const;

/** Only the first `key` of a row's value is ever read; one stable key per row. */
interface Row {
  key: number;
  value: string;
}

let rowSeq = 0;

function toRows(values: string[]): Row[] {
  const rows = values.map((value) => ({ key: rowSeq++, value }));
  return rows.length > 0 ? rows : [{ key: rowSeq++, value: "" }];
}

function money(n: number): string {
  const sign = n > 0 ? "+" : n < 0 ? "-" : "";
  const amount = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(n));
  return `${sign}$${amount}`;
}

function pnlClass(n: number): string {
  return n > 0 ? "text-gain" : n < 0 ? "text-loss" : "text-be";
}

function StatCell({
  label,
  value,
  valueClass = "",
}: {
  label: string;
  value: React.ReactNode;
  valueClass?: string;
}) {
  return (
    <div className="min-w-0 border border-hair bg-panel px-3.5 py-3">
      <div className="spec-label truncate">{label}</div>
      <div
        className={`data mt-1.5 text-base font-semibold break-words sm:text-lg ${valueClass}`}
      >
        {value}
      </div>
    </div>
  );
}

/**
 * Structured list of short one-line reflections ("wins" / "mistakes"). Rows
 * are plain state; blank rows are dropped on save. Enter is reserved for a new
 * row rather than a submit, so the form is a set of discrete entries.
 */
function EntryList({
  label,
  hint,
  addLabel,
  rows,
  onAdd,
  onChange,
  onRemove,
}: {
  label: string;
  hint?: string;
  addLabel: string;
  rows: Row[];
  onAdd: () => void;
  onChange: (key: number, value: string) => void;
  onRemove: (key: number) => void;
}) {
  return (
    <div>
      <label className="spec-label mb-2 block">
        {label}
        {hint ? <span className="text-dim"> {hint}</span> : null}
      </label>
      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.key} className="flex gap-2">
            <input
              type="text"
              value={row.value}
              maxLength={240}
              onChange={(e) => onChange(row.key, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onAdd();
                }
              }}
              placeholder="One line"
              className="field min-h-10 text-sm"
            />
            <button
              type="button"
              onClick={() => onRemove(row.key)}
              aria-label={`Remove ${label} entry`}
              className="btn min-h-10 shrink-0 px-3"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="btn mt-2 min-h-10 w-full"
      >
        <Plus className="h-4 w-4" strokeWidth={1.5} />
        {addLabel}
      </button>
    </div>
  );
}

export default function DailyRecallForm({
  day,
  initial,
  stats,
  embedded = false,
  onSaved,
  onCancel,
}: {
  /** Local day key the form edits, `"YYYY-MM-DD"`. */
  day: string;
  /** Existing note for the day, or null when none has been saved yet. */
  initial: DailyRecall | null;
  stats: RecallDayStats | null;
  /**
   * Inside the recall sheet the surrounding modal already supplies the panel
   * and header, so the form drops its own chrome and stays flush.
   */
  embedded?: boolean;
  /** Called after a successful save (the sheet closes itself). */
  onSaved?: () => void;
  /** When provided, a Cancel button is shown beside the submit. */
  onCancel?: () => void;
}) {
  const [wins, setWins] = useState<Row[]>(() =>
    toRows(initial?.wins ?? [])
  );
  const [mistakes, setMistakes] = useState<Row[]>(() =>
    toRows(initial?.mistakes ?? [])
  );
  const [tomorrow, setTomorrow] = useState(initial?.tomorrow ?? "");
  const [lesson, setLesson] = useState(initial?.lesson ?? "");
  const [journal, setJournal] = useState(initial?.journal ?? "");
  const [emotion, setEmotion] = useState(initial?.emotion ?? "");
  const [grade, setGrade] = useState<number | null>(
    initial?.discipline_grade ?? null
  );
  // Flips to true after the first save so the button reads "Update Recall"
  // without needing a remount to pick up the new `initial` prop.
  const [saved, setSaved] = useState(initial != null);

  function addRow(setter: React.Dispatch<React.SetStateAction<Row[]>>) {
    setter((prev) => [...prev, { key: rowSeq++, value: "" }]);
  }

  function changeRow(
    setter: React.Dispatch<React.SetStateAction<Row[]>>,
    key: number,
    value: string
  ) {
    setter((prev) =>
      prev.map((row) => (row.key === key ? { ...row, value } : row))
    );
  }

  function removeRow(
    setter: React.Dispatch<React.SetStateAction<Row[]>>,
    key: number
  ) {
    setter((prev) => {
      const next = prev.filter((row) => row.key !== key);
      return next.length > 0 ? next : [{ key: rowSeq++, value: "" }];
    });
  }

  // An async form action, so `SubmitButton`'s `useFormStatus` reports pending
  // for its duration (wrapping this in `startTransition` would detach it).
  async function handleSubmit() {
    const wasSaved = saved;
    const result = await saveDailyRecall(
      {
        wins: wins.map((row) => row.value),
        mistakes: mistakes.map((row) => row.value),
        tomorrow,
        lesson,
        journal,
        emotion,
        discipline_grade: grade,
      },
      Math.floor(Date.now() / 1000),
      day
    );
    if (!result.ok) {
      toast.error(result.error ?? "Couldn't save the recall");
      return;
    }
    setSaved(true);
    toast.success(wasSaved ? "Recall updated" : "Recall saved", {
      description: formatDayKey(day),
    });
    onSaved?.();
  }

  return (
    <form
      action={handleSubmit}
      className={
        embedded
          ? "@container"
          : "reg-marks @container border border-hair bg-panel p-5 sm:p-6"
      }
    >
      {!embedded && (
        <div className="mb-5 flex items-center justify-between border-b border-hair pb-3">
          <span className="spec-label-strong">Daily Recall</span>
          <span className="spec-label">{formatDayKey(day)}</span>
        </div>
      )}

      {stats && stats.total_trades > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-3 @2xl:grid-cols-4">
          <StatCell
            label="Net P&L"
            value={money(stats.total_pnl)}
            valueClass={pnlClass(stats.total_pnl)}
          />
          <StatCell label="Trades" value={stats.total_trades} />
          <StatCell
            label="Record"
            value={`${stats.winning_trades}W · ${stats.losing_trades}L`}
          />
          <StatCell label="Break-even" value={stats.break_even_trades} />
        </div>
      )}

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 @xl:grid-cols-2">
          <EntryList
            label="What went well"
            addLabel="Add win"
            rows={wins}
            onAdd={() => addRow(setWins)}
            onChange={(key, value) => changeRow(setWins, key, value)}
            onRemove={(key) => removeRow(setWins, key)}
          />
          <EntryList
            label="What went wrong"
            addLabel="Add mistake"
            rows={mistakes}
            onAdd={() => addRow(setMistakes)}
            onChange={(key, value) => changeRow(setMistakes, key, value)}
            onRemove={(key) => removeRow(setMistakes, key)}
          />
        </div>

        <div>
          <label className="spec-label mb-2 block">Execution grade</label>
          <div className="grid grid-cols-5 border border-hair">
            {GRADES.map((g, i) => (
              <button
                key={g}
                type="button"
                onClick={() => setGrade((prev) => (prev === g ? null : g))}
                data-active={grade === g}
                aria-label={`Grade ${g} of 5`}
                className={`min-h-11 font-data text-xs uppercase tracking-[0.14em] text-dim transition-colors data-[active=true]:bg-ink data-[active=true]:font-semibold data-[active=true]:text-page ${
                  i > 0 ? "border-l border-hair" : ""
                }`}
              >
                {g}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-dim">
            How cleanly did you execute today, independent of P&L?
          </p>
        </div>

        <div>
          <label className="spec-label mb-2 block">
            End-of-day emotion <span className="text-dim">/ opt</span>
          </label>
          <div className="no-scrollbar flex flex-wrap gap-1.5">
            {EMOTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() =>
                  setEmotion((prev) => (prev === option ? "" : option))
                }
                data-active={emotion === option}
                className="chip"
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="recall-tomorrow" className="spec-label mb-2 block">
            Do differently tomorrow
          </label>
          <input
            id="recall-tomorrow"
            type="text"
            value={tomorrow}
            maxLength={240}
            onChange={(e) => setTomorrow(e.target.value)}
            placeholder="One change for the next session"
            className="field sm:text-sm"
          />
        </div>

        <div>
          <label htmlFor="recall-lesson" className="spec-label mb-2 block">
            Lesson to keep <span className="text-dim">/ opt</span>
          </label>
          <textarea
            id="recall-lesson"
            rows={3}
            value={lesson}
            maxLength={4000}
            onChange={(e) => setLesson(e.target.value)}
            placeholder="The takeaway you want to remember"
            className="field h-auto resize-none py-3 font-sans leading-relaxed sm:text-sm"
          />
        </div>

        <div>
          <label htmlFor="recall-journal" className="spec-label mb-2 block">
            Notes <span className="text-dim">/ opt</span>
          </label>
          <textarea
            id="recall-journal"
            rows={5}
            value={journal}
            maxLength={4000}
            onChange={(e) => setJournal(e.target.value)}
            placeholder="Market context, state of mind, anything else..."
            className="field h-auto resize-none py-3 font-sans leading-relaxed sm:text-sm"
          />
        </div>
      </div>

      <input type="hidden" name="day" value={day} />

      <div className={`flex flex-col gap-2.5 sm:flex-row ${embedded ? "mt-6" : "mt-5"}`}>
        <SubmitButton
          className="btn btn-primary min-h-12 flex-1 sm:flex-none sm:px-8"
          pendingText="Saving…"
        >
          {saved ? "Update Recall" : "Save Recall"}
        </SubmitButton>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="btn min-h-12 flex-1 sm:flex-none"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
