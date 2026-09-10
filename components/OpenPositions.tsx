"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Trade } from "@/lib/db";
import { closeTrade } from "@/app/actions";
import { contractSize } from "@/lib/calc";

interface OpenPositionsProps {
  trades: Trade[];
}

const POLL_MS = 15000;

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
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-12">
      <h2 className="mb-4 text-xs uppercase tracking-wider text-white/60">
        Open Positions
      </h2>
      <div className="divide-y divide-white/10 border border-white/20">
        {trades.map((trade) => {
          const price = prices[trade.symbol];
          const pnl = unrealizedPnl(trade);
          const pnlFormatted =
            pnl != null ? `${pnl > 0 ? "+" : pnl < 0 ? "-" : ""}$${Math.abs(pnl).toFixed(2)}` : null;
          const pnlClass =
            pnl == null
              ? ""
              : pnl > 0
              ? "text-[#22d3ee]"
              : pnl < 0
              ? "text-[#fb7185]"
              : "";
          const isClosing = closingId === trade.id;

          return (
            <div key={trade.id} className="p-4">
              <div className="space-y-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-2 sm:space-y-0">
                {/* Symbol + live P&L (mobile row), unwrapped into the desktop flex row */}
                <div className="flex items-center justify-between gap-3 sm:contents">
                  <div className="flex items-baseline gap-3">
                    <span className="font-semibold">{trade.symbol}</span>
                    <span
                      className={`text-xs tracking-wider ${
                        trade.direction === "long"
                          ? "text-[#22d3ee]"
                          : "text-[#fb7185]"
                      }`}
                    >
                      {trade.direction.toUpperCase()}
                    </span>
                  </div>
                  <div
                    className={`text-lg font-semibold tabular-nums sm:min-w-24 sm:text-sm ${pnlClass}`}
                  >
                    {pnlFormatted ?? "—"}
                  </div>
                </div>

                <div className="text-sm tabular-nums text-white/60">
                  Entry ${trade.entry_price.toFixed(2)}
                  {" · "}
                  {trade.lot_size ?? "—"} lot
                </div>

                <div className="text-sm tabular-nums">
                  {price != null ? (
                    <span>
                      Live ${price.toFixed(2)}
                      {sources[trade.symbol] && (
                        <span className="ml-1 text-xs text-white/40 sm:inline">
                          ({sources[trade.symbol]})
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-white/40">Live price —</span>
                  )}
                </div>

                <div className="sm:ml-auto">
                  {isClosing ? (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
                      <input
                        type="number"
                        step="any"
                        inputMode="decimal"
                        value={exitDraft}
                        onChange={(e) => setExitDraft(e.target.value)}
                        placeholder="Exit price"
                        className="h-11 w-full border border-white/20 bg-black px-3 text-base tabular-nums text-white focus:border-white/40 focus:outline-none sm:h-auto sm:w-28 sm:px-2 sm:py-1.5 sm:text-sm"
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={confirmClose}
                          disabled={busy || !exitDraft}
                          className="min-h-11 flex-1 bg-white px-3 py-1.5 text-xs text-black transition-colors hover:bg-white/80 disabled:opacity-50 sm:min-h-0 sm:flex-none"
                        >
                          {busy ? "..." : "CONFIRM"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setClosingId(null)}
                          disabled={busy}
                          className="min-h-11 flex-1 border border-white/20 px-3 py-1.5 text-xs text-white/60 transition-colors hover:border-white/40 hover:text-white disabled:opacity-50 sm:min-h-0 sm:flex-none"
                        >
                          CANCEL
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startClose(trade)}
                      className="min-h-11 w-full border border-white/20 px-3 text-xs tracking-wider transition-colors hover:border-white/40 sm:w-auto"
                    >
                      CLOSE AT MARKET
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
