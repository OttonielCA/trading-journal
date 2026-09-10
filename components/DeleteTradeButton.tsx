"use client";

import { useState } from "react";
import { removeTrade } from "@/app/actions";
import { useRouter } from "next/navigation";

export default function DeleteTradeButton({
  tradeId,
  tradePosition
}: {
  tradeId: number;
  tradePosition?: number;
}) {
  const [showConfirm, setShowConfirm] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    await removeTrade(tradeId);
    router.push("/trades");
  }

  const displayNumber = tradePosition ?? tradeId;

  if (showConfirm) {
    return (
      <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
        <div className="mx-4 max-w-md border-2 border-[#fb7185] bg-black p-6 sm:p-8">
          <h3 className="mb-4 text-xl font-bold tracking-tight">
            DELETE TRADE #{displayNumber}?
          </h3>
          <p className="mb-6 text-white/60">
            This action cannot be undone. The trade will be permanently removed
            from your journal.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
            <button
              onClick={handleDelete}
              className="min-h-12 flex-1 border-2 border-[#fb7185] px-6 py-3 text-sm font-medium uppercase tracking-wider text-[#fb7185] transition-colors hover:bg-[#fb7185]/10"
            >
              Confirm Delete
            </button>
            <button
              onClick={() => setShowConfirm(false)}
              className="brutalist-button min-h-12 flex-1"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className="min-h-12 w-full border border-[#fb7185] px-6 py-3 text-sm font-medium uppercase tracking-wider text-[#fb7185] transition-colors hover:bg-[#fb7185]/10 sm:w-auto"
    >
      Delete Trade
    </button>
  );
}
