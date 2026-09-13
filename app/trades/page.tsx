import { cookies } from "next/headers";
import { getTrades, getStats } from "@/lib/db";
import { requireUser } from "@/lib/supabase/server";
import { TZ_COOKIE, parseTimeZoneCookie } from "@/lib/dates";
import TradeList from "@/components/TradeList";
import StatsBar from "@/components/StatsBar";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function TradesPage() {
  const user = await requireUser();
  const timeZone = parseTimeZoneCookie(
    (await cookies()).get(TZ_COOKIE)?.value
  );
  const trades = await getTrades(user.id, 100);
  const stats = await getStats(user.id, 30);

  return (
    <div className="min-h-screen bg-page text-ink">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8 xl:max-w-6xl 2xl:max-w-7xl">
        <PageHeader title="ALL TRADES" />

        <StatsBar stats={stats} mode="horizontal" />

        <div className="mt-12">
          <div className="mb-5 spec-label-strong">
            Trade History · {trades.length}
          </div>
          <TradeList
            trades={trades}
            showViewAllButton={false}
            timeZone={timeZone}
          />
        </div>
      </div>
    </div>
  );
}
