"use client";

import { useState } from "react";
import DeleteTradeDrawer from "@/components/DeleteTradeDrawer";

export default function DeleteTradeButton({
  tradeId,
  tradePosition,
}: {
  tradeId: number;
  tradePosition?: number;
}) {
  const [open, setOpen] = useState(false);
  const displayNumber = tradePosition ?? tradeId;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-danger min-h-12 w-full sm:w-auto sm:px-8"
      >
        Delete Trade
      </button>

      <DeleteTradeDrawer
        open={open}
        onOpenChange={setOpen}
        tradeId={tradeId}
        label={`#${displayNumber}`}
      />
    </>
  );
}
