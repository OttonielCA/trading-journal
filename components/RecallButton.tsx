"use client";

import { BookOpen } from "lucide-react";
import { useRecallSheet } from "@/components/RecallSheetController";

/**
 * The journal page's daily-recall entry point, shown from `sm` up (on phones
 * the dock's Log chooser is the only way in). Always available — the label
 * reflects whether today's recall exists, and `highlight` keeps the old nudge
 * emphasis for a day that has trades but no recall written yet.
 */
export default function RecallButton({
  hasTodayRecall,
  highlight = false,
}: {
  hasTodayRecall: boolean;
  /** Emphasise the button while the day still needs a recall. */
  highlight?: boolean;
}) {
  const { openRecall, prefetchRecall } = useRecallSheet();

  return (
    <button
      type="button"
      onClick={() => openRecall()}
      onMouseEnter={() => prefetchRecall()}
      onFocus={() => prefetchRecall()}
      className={`btn hidden min-h-12 w-full justify-center sm:flex ${
        highlight ? "btn-primary" : ""
      }`}
    >
      <BookOpen className="h-4 w-4" strokeWidth={1.5} />
      {hasTodayRecall ? "Edit Daily Recall" : "Write Daily Recall"}
    </button>
  );
}
