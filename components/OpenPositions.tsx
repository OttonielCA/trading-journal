"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Trade } from "@/lib/db";
import { closeTrade } from "@/app/actions";
import { contractSize } from "@/lib/calc";
import { toast } from "sonner";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";

interface OpenPositionsProps {
  trades: Trade[];
}

const POLL_MS = 15000;

function pnlClass(n: number | null): string {
  if (n == null) return "text-dim";
  return n > 0 ? "text-gain" : n < 0 ? "text-loss" : "text-be";
}

export default function OpenPositions({ trades }: OpenPositionsProps) {
  const router = useRouter();
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [sources, setSources] = useState<Record<string, string>>({});
  const [closingId, setClosingId] = useState<number | null>(null);
  const [exitDraft, setExitDraft] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (trades.length === 0) return;
    let cancelled = false;

    async function poll() {
      const symbols = Array.from(new Set(trades.map((t) => t.symbol)));
      const nextPrices: Record<string, number> = {};
      const nextSources: Record<string, string> = {};
      await Promise.all(
        symbols.map(async (symbol) => {
          try {
            const res = await fetch(
              `/api/price?symbol=${encodeURIComponent(symbol)}`,
              { signal: AbortSignal.timeout(8000) }
            );
            if (res.ok) {
              const data = await res.json();
              if (typeof data.price === "number" && data.price > 0) {
                nextPrices[symbol] = data.price;
                nextSources[symbol] = data.source;
              }
            }
          } catch {
            // price stays missing; UI falls back to "—"
          }
        })
      );
      if (!cancelled && Object.keys(nextPrices).length > 0) {
        setPrices((prev) => ({ ...prev, ...nextPrices }));
        setSources((prev) => ({ ...prev, ...nextSources }));
      }
    }

    poll();
    const interval = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [trades]);

  if (trades.length === 0) return null;

  function unrealizedPnl(trade: Trade): number | null {
    const price = prices[trade.symbol];
    if (price == null || !trade.lot_size) return null;
    const diff =
      trade.direction === "long"
        ? price - trade.entry_price
        : trade.entry_price - price;
    return diff * trade.lot_size * contractSize(trade.symbol);
  }

  function startClose(trade: Trade) {
    setClosingId(trade.id!);
    const live = prices[trade.symbol];
    setExitDraft(live != null ? live.toString() : "");
  }

  async function confirmClose() {
    if (closingId == null) return;
    const exitPrice = parseFloat(exitDraft);
    if (!Number.isFinite(exitPrice) || exitPrice <= 0) return;
    setBusy(true);
    try {
      await closeTrade(closingId, exitPrice);
      setClosingId(null);
      setExitDraft("");
      toast.success("Position closed", {
        description: `Exit @ ${exitPrice.toFixed(2)}`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const closingTrade = trades.find((t) => t.id === closingId) ?? null;

  return (
    <div className="mb-12">
      <div className="mb-4 flex items-center justify-between">
        <span className="spec-label-strong">Open Positions</span>
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-signal" />
          <span className="spec-label">Live</span>
        </span>
      </div>

      <div className="divide-y divide-hair border border-hair bg-panel">
        {trades.map((trade) => {
          const price = prices[trade.symbol];
          const pnl = unrealizedPnl(trade);
          const pnlFormatted =
            pnl != null
              ? `${pnl > 0 ? "+" : pnl < 0 ? "-" : ""}$${Math.abs(pnl).toFixed(2)}`
              : null;

          return (
            <div key={trade.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-heading text-lg font-bold tracking-tight">
                    {trade.symbol}
                  </span>
                  <span
                    className={`stamp ${
                      trade.direction === "long" ? "text-gain" : "text-loss"
                    }`}
                  >
                    {trade.direction}
                  </span>
                </div>
                <span
                  className={`data text-xl font-semibold ${pnlClass(pnl)}`}
                >
                  {pnlFormatted ?? "—"}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-dim">
                <span>
                  Entry <span className="text-ink">${trade.entry_price.toFixed(2)}</span>
                </span>
                <span>
                  Live{" "}
                  <span className="text-ink">
                    {price != null ? `$${price.toFixed(2)}` : "—"}
                  </span>
                  {sources[trade.symbol] && (
                    <span className="ml-1 text-dim/70">({sources[trade.symbol]})</span>
                  )}
                </span>
                <span>
                  Size <span className="text-ink">{trade.lot_size ?? "—"}</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => startClose(trade)}
                className="btn mt-3 min-h-10 w-full sm:w-auto sm:px-5"
              >
                Close at Market
              </button>
            </div>
          );
        })}
      </div>

      <Drawer
        open={closingId != null}
        onOpenChange={(open) => {
          if (!open) setClosingId(null);
        }}
        showSwipeHandle
      >
        <DrawerContent className="border-t border-hair bg-panel text-ink">
          <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
            <span className="spec-label-strong">Close Position</span>
            <DrawerTitle className="display-md mt-1 text-lg text-ink">
              {closingTrade?.symbol} · {closingTrade?.direction}
            </DrawerTitle>
          </DrawerHeader>

          <div className="space-y-4 px-5 py-5">
            <div className="flex items-center justify-between border border-hair px-3 py-3">
              <span className="spec-label">Entry</span>
              <span className="data text-sm">
                ${closingTrade?.entry_price.toFixed(2)}
              </span>
            </div>
            <div>
              <label htmlFor="exit" className="spec-label mb-2 block">
                Exit Price
              </label>
              <input
                id="exit"
                type="number"
                step="any"
                inputMode="decimal"
                value={exitDraft}
                onChange={(e) => setExitDraft(e.target.value)}
                placeholder="0.00"
                autoFocus
                className="field text-lg font-medium"
              />
            </div>
          </div>

          <DrawerFooter className="flex-row gap-2.5 border-t border-hair px-5 py-4">
            <button
              type="button"
              onClick={confirmClose}
              disabled={busy || !exitDraft}
              className="btn btn-primary min-h-12 flex-1 disabled:opacity-40"
            >
              {busy ? "Closing…" : "Confirm"}
            </button>
            <button
              type="button"
              onClick={() => setClosingId(null)}
              disabled={busy}
              className="btn min-h-12 flex-1 disabled:opacity-40"
            >
              Cancel
            </button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
