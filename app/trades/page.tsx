import { getTrades, getStats } from "@/lib/db";
import TradeList from "@/components/TradeList";
import StatsBar from "@/components/StatsBar";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function TradesPage() {
  const trades = await getTrades(100);
  const stats = await getStats(30);

  const metadata = `${new Date()
    .toLocaleDateString("en-US", { month: "long", year: "numeric" })
    .toUpperCase()} • 30D`;

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8 xl:max-w-6xl 2xl:max-w-7xl">
        <PageHeader
          title="ALL TRADES"
          metadata={metadata}
          backLink={{ href: "/", label: "Journal" }}
        />

        <StatsBar stats={stats} mode="horizontal" />

        <div className="mt-12">
          <div className="mb-6 text-xs uppercase tracking-wider text-white/60">
            Trade History ({trades.length} Trades)
          </div>
          <TradeList trades={trades} showViewAllButton={false} />
        </div>
      </div>
    </div>
  );
}
