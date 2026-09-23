import { cookies } from "next/headers";
import { getTrades, getStats, getTodayStats, getRecentSymbols, getOpenTrades, getPlannedTrades, getEventCounts, getDailyRecall, getPnlAfter } from "@/lib/db";
import { getProfile } from "@/lib/profile";
import { liveBalance } from "@/lib/balance";
import { requireUser } from "@/lib/supabase/server";
import { TZ_COOKIE, parseTimeZoneCookie, todayDayKey } from "@/lib/dates";
import TradeForm from "@/components/TradeForm";
import TradeList from "@/components/TradeList";
import StatsBar from "@/components/StatsBar";
import PageTransition from "@/components/PageTransition";
import OpenPositions from "@/components/OpenPositions";
import PlannedTrades from "@/components/PlannedTrades";
import RecallButton from "@/components/RecallButton";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireUser();
  const timeZone = parseTimeZoneCookie(
    (await cookies()).get(TZ_COOKIE)?.value
  );
  // One round-trip's worth of latency: postgres.js pools, so these run
  // concurrently instead of stacking five sequential awaits.
  const [trades, stats, today, recentSymbols, openTrades, plannedTrades, todayRecall, profile] =
    await Promise.all([
      getTrades(user.id, 5),
      getStats(user.id, 30),
      getTodayStats(user.id, timeZone),
      getRecentSymbols(user.id, 5),
      getOpenTrades(user.id),
      getPlannedTrades(user.id),
      getDailyRecall(user.id, todayDayKey(timeZone)),
      getProfile(user.id),
    ]);
  const eventCounts = await getEventCounts(
    user.id,
    openTrades.map((t) => t.id!).filter((id) => id != null)
  );
  // Live account balance: the saved current balance plus P&L settled after it.
  const pnlAfter =
    profile?.balance_as_of != null
      ? await getPnlAfter(user.id, profile.balance_as_of)
      : 0;
  const currentBalance = liveBalance(
    profile?.starting_balance ?? null,
    profile?.current_balance ?? null,
    pnlAfter
  );
  // Nudge only once the day has trades and no recall has been written yet.
  const showRecallNudge = today.total_trades > 0 && !todayRecall;

  return (
    <PageTransition className="bg-page text-ink">
      <div className="mx-auto max-w-5xl px-4 pb-6 sm:pb-8 xl:max-w-6xl 2xl:max-w-7xl">
        <div className="mb-12 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-stretch">
          <TradeForm recentSymbols={recentSymbols} timeZone={timeZone} />
          <div className="flex flex-col gap-6">
            <div className="flex-1">
              <StatsBar
                stats={stats}
                today={today}
                mode="summary"
                currency={profile?.base_currency ?? null}
                currentBalance={currentBalance}
                startingBalance={profile?.starting_balance ?? null}
              />
            </div>
            <RecallButton
              hasTodayRecall={todayRecall != null}
              highlight={showRecallNudge}
            />
          </div>
        </div>

        <PlannedTrades trades={plannedTrades} />

        <OpenPositions trades={openTrades} eventCounts={eventCounts} />

        <div className="border-t border-hair pt-12">
          <TradeList trades={trades} timeZone={timeZone} />
        </div>
      </div>
    </PageTransition>
  );
}
