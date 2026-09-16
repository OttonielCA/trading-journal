import { cookies } from "next/headers";
import { getTrades, getTradeCount, getStats } from "@/lib/db";
import { requireUser } from "@/lib/supabase/server";
import { TZ_COOKIE, parseTimeZoneCookie } from "@/lib/dates";
import TradeHistory from "@/components/TradeHistory";
import StatsBar from "@/components/StatsBar";
import PageTransition from "@/components/PageTransition";

export const dynamic = "force-dynamic";

export default async function TradesPage() {
  const user = await requireUser();
  const timeZone = parseTimeZoneCookie(
    (await cookies()).get(TZ_COOKIE)?.value
  );
  const [trades, total, stats] = await Promise.all([
    getTrades(user.id, 20),
    getTradeCount(user.id),
    getStats(user.id, 30),
  ]);

  return (
    <PageTransition className="bg-page text-ink">
      <div className="mx-auto max-w-5xl px-4 pb-6 sm:pb-8 xl:max-w-6xl 2xl:max-w-7xl">
        <StatsBar stats={stats} mode="horizontal" />

        <div className="mt-12">
          <TradeHistory
            initialTrades={trades}
            initialTotal={total}
            timeZone={timeZone}
          />
        </div>
      </div>
    </PageTransition>
  );
}
