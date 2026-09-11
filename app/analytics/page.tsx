import { getClosedTrades } from "@/lib/db";
import { requireUser } from "@/lib/supabase/server";
import PageHeader from "@/components/PageHeader";
import AnalyticsDashboard from "@/components/analytics/AnalyticsDashboard";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const user = await requireUser();
  const trades = await getClosedTrades(user.id, 5000);

  return (
    <div className="min-h-screen bg-page text-ink">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8 xl:max-w-6xl 2xl:max-w-7xl">
        <PageHeader title="ANALYTICS" />
        <AnalyticsDashboard trades={trades} />
      </div>
    </div>
  );
}
