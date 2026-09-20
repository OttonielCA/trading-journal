import { cookies } from "next/headers";
import {
  getTrades,
  getTradeCount,
  getStats,
  getDailyRecall,
  getDailyRecalls,
} from "@/lib/db";
import { requireUser } from "@/lib/supabase/server";
import { TZ_COOKIE, parseTimeZoneCookie, todayDayKey } from "@/lib/dates";
import TradeHistory from "@/components/TradeHistory";
import StatsBar from "@/components/StatsBar";
import PageTransition from "@/components/PageTransition";
import HistoryView from "@/components/HistoryView";

export const dynamic = "force-dynamic";

/** Head page of recall history; the view filters this set client-side. */
const RECALL_LIMIT = 100;

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const user = await requireUser();
  const { view } = await searchParams;
  const timeZone = parseTimeZoneCookie(
    (await cookies()).get(TZ_COOKIE)?.value
  );
  const [trades, total, stats, todayRecall, recalls] = await Promise.all([
    getTrades(user.id, 20),
    getTradeCount(user.id),
    getStats(user.id, 30),
    getDailyRecall(user.id, todayDayKey(timeZone)),
    getDailyRecalls(user.id, RECALL_LIMIT),
  ]);

  return (
    <PageTransition className="bg-page text-ink">
      <div className="mx-auto max-w-5xl px-4 pb-6 sm:pb-8 xl:max-w-6xl 2xl:max-w-7xl">
        <StatsBar stats={stats} mode="horizontal" />

        <div className="mt-12">
          <HistoryView
            initialView={view === "recall" ? "recall" : "trades"}
            hasTodayRecall={todayRecall != null}
            recalls={recalls}
            tradesSlot={
              <TradeHistory
                initialTrades={trades}
                initialTotal={total}
                timeZone={timeZone}
              />
            }
          />
        </div>
      </div>
    </PageTransition>
  );
}
