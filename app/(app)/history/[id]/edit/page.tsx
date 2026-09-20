import { cookies } from "next/headers";
import { getTradeById, getTradeEvents } from "@/lib/db";
import { requireUser } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import PageTransition from "@/components/PageTransition";
import EditTradeForm from "@/components/EditTradeForm";
import TradeEventTimeline from "@/components/TradeEventTimeline";
import TradeEventComposer from "@/components/TradeEventComposer";
import { TZ_COOKIE, parseTimeZoneCookie } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function EditTradePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const trade = await getTradeById(user.id, parseInt(id));
  if (!trade) notFound();

  const events = await getTradeEvents(user.id, trade.id!);
  const timeZone = parseTimeZoneCookie(
    (await cookies()).get(TZ_COOKIE)?.value
  );

  return (
    <PageTransition className="bg-page text-ink">
      <div className="mx-auto max-w-5xl space-y-6 px-4 pb-8 xl:max-w-6xl 2xl:max-w-7xl">
        <EditTradeForm trade={trade} />

        <section className="reg-marks border border-hair bg-panel p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between border-b border-hair pb-3">
            <span className="spec-label-strong">Management</span>
            <span className="spec-label">
              {events.length} event{events.length === 1 ? "" : "s"}
            </span>
          </div>
          <TradeEventTimeline
            events={events}
            timeZone={timeZone}
            editable
            emptyLabel="No activity recorded for this trade."
          />
          <div className="mt-4 border-t border-hair pt-4">
            <TradeEventComposer trade={trade} allowTimestamp />
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
