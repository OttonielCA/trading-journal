"use client";

import { useState } from "react";
import type { DailyRecall } from "@/lib/db";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RecallHistory from "@/components/RecallHistory";
import { useRecallSheet } from "@/components/RecallSheetController";

type View = "trades" | "recall";

/**
 * The History page body: a Trades / Recall tab bar over the two histories.
 * The trade history is a server-rendered slot (it owns its own paging); the
 * recall history and its "New Recall" button live here because the button
 * opens the global recall sheet.
 *
 * Both tabs stay mounted so scroll position and any loaded trade pages survive
 * toggling.
 */
export default function HistoryView({
  tradesSlot,
  recalls,
  hasTodayRecall,
  initialView = "trades",
}: {
  tradesSlot: React.ReactNode;
  recalls: DailyRecall[];
  /** Whether today's recall already exists (drives the button label). */
  hasTodayRecall: boolean;
  /** Deep-link target, e.g. `/history?view=recall`. */
  initialView?: View;
}) {
  const [view, setView] = useState<View>(initialView);
  const { openRecall } = useRecallSheet();

  return (
    <div>
      <div className="mb-6">
        <Tabs value={view} onValueChange={(value) => setView(value as View)}>
          <TabsList variant="line">
            <TabsTrigger
              value="trades"
              className="font-data text-[11px] uppercase tracking-[0.14em]"
            >
              Trades
            </TabsTrigger>
            <TabsTrigger
              value="recall"
              className="font-data text-[11px] uppercase tracking-[0.14em]"
            >
              Recall
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div hidden={view !== "trades"}>{tradesSlot}</div>
      <div hidden={view !== "recall"}>
        <RecallHistory
          recalls={recalls}
          hasTodayRecall={hasTodayRecall}
          onNewRecall={() => openRecall()}
          onEditRecall={(day) => openRecall(day)}
        />
      </div>
    </div>
  );
}
