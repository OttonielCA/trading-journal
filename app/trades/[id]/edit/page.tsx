import { getTradeById } from "@/lib/db";
import { requireUser } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import PageTransition from "@/components/PageTransition";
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

  return (
    <PageTransition className="bg-page text-ink">
      <div className="mx-auto max-w-5xl px-4 pb-8 xl:max-w-6xl 2xl:max-w-7xl">
        <EditTradeForm trade={trade} />
      </div>
    </PageTransition>
  );
}
