"use client";

import { Repeat } from "lucide-react";
import type { Trade } from "@/lib/db";
import { useQuickLog } from "@/components/QuickLogController";
import { tradePrefill } from "@/lib/personalization";

/** Opens the quick-log drawer with a similar setup (new trade, current time). */
export default function LogAgainButton({ trade }: { trade: Trade }) {
  const { openQuickLog } = useQuickLog();

  return (
    <button
      type="button"
      onClick={() => openQuickLog(tradePrefill(trade))}
      title="New trade · same setup · now"
      className="btn min-h-12 w-full sm:w-auto sm:px-8"
    >
      <Repeat className="h-4 w-4" strokeWidth={1.5} />
      Log similar
    </button>
  );
}
