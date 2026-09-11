import { getTrades, getStats, getTodayStats, getRecentSymbols, getOpenTrades } from "@/lib/db";
import { requireUser } from "@/lib/supabase/server";
import TradeForm from "@/components/TradeForm";
import TradeList from "@/components/TradeList";
import StatsBar from "@/components/StatsBar";
import PageHeader from "@/components/PageHeader";
import OpenPositions from "@/components/OpenPositions";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireUser();
  const trades = await getTrades(user.id, 10);
  const stats = await getStats(user.id, 30);
  const today = await getTodayStats(user.id);
  const recentSymbols = await getRecentSymbols(user.id, 5);
  const openTrades = await getOpenTrades(user.id);

  return (
    <div className="min-h-screen bg-page text-ink">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8 xl:max-w-6xl 2xl:max-w-7xl">
        <PageHeader title="TRADING JOURNAL" />

        <div className="mb-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <TradeForm recentSymbols={recentSymbols} />
          <StatsBar stats={stats} today={today} mode="summary" />
        </div>

        <OpenPositions trades={openTrades} />

        <div className="border-t border-hair pt-12">
          <TradeList trades={trades} />
        </div>
      </div>
    </div>
  );
}
