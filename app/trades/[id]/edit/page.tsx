import { getTradeById, getTradePosition } from "@/lib/db";
import { requireUser } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import EditTradeForm from "@/components/EditTradeForm";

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

  const tradePosition = await getTradePosition(user.id, parseInt(id));

  return (
    <div className="min-h-screen bg-page text-ink">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <PageHeader
          title={`EDIT TRADE #${tradePosition}`}
          backLink={{ href: `/trades/${trade.id}`, label: "Cancel" }}
        />
        <EditTradeForm trade={trade} />
      </div>
    </div>
  );
}
