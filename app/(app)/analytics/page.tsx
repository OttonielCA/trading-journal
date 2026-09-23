import { getAnalyticsTrades, getManagementTrades, getPipelineTrades } from "@/lib/db";
import { getProfile } from "@/lib/profile";
import { requireUser } from "@/lib/supabase/server";
import PageTransition from "@/components/PageTransition";
import AnalyticsDashboard from "@/components/analytics/AnalyticsDashboard";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const user = await requireUser();
  const [trades, managementFlags, pipelineTrades, profile] = await Promise.all([
    getAnalyticsTrades(user.id, 5000),
    getManagementTrades(user.id),
    getPipelineTrades(user.id),
    getProfile(user.id),
  ]);

  return (
    <PageTransition className="bg-page text-ink">
      <div className="mx-auto max-w-5xl px-4 pb-6 sm:pb-8 xl:max-w-6xl 2xl:max-w-7xl">
        <AnalyticsDashboard
          trades={trades}
          managementFlags={managementFlags}
          pipelineTrades={pipelineTrades}
          currency={profile?.base_currency ?? null}
          startingBalance={profile?.starting_balance ?? null}
          currentBalance={profile?.current_balance ?? null}
          balanceAsOf={profile?.balance_as_of ?? null}
        />
      </div>
    </PageTransition>
  );
}
