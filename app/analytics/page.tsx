import { getClosedTrades } from "@/lib/db";
import { requireUser } from "@/lib/supabase/server";
import PageTransition from "@/components/PageTransition";
import AnalyticsDashboard from "@/components/analytics/AnalyticsDashboard";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const user = await requireUser();
  const trades = await getClosedTrades(user.id, 5000);

  return (
    <PageTransition className="bg-page text-ink">
      <div className="mx-auto max-w-5xl px-4 pb-6 sm:pb-8 xl:max-w-6xl 2xl:max-w-7xl">
        <AnalyticsDashboard trades={trades} />
      </div>
    </PageTransition>
  );
}
