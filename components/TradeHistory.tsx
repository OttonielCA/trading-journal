"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Trade } from "@/lib/db";
import { fetchTrades } from "@/app/actions";
import TradeList from "@/components/TradeList";

const PAGE_SIZES = [20, 50, 100] as const;
type PageSize = (typeof PAGE_SIZES)[number] | "all";

/** Chunk size used when the viewer picks "All" or keeps scrolling. */
const CHUNK = 100;

interface TradeHistoryProps {
  initialTrades: Trade[];
  initialTotal: number;
  /** Viewer's IANA timezone (from the server) for display formatting. */
  timeZone?: string;
}

/**
 * Full trade history: the newest 20 render on the server, then the next chunk
 * streams in as the sentinel scrolls into view until the last trade. The
 * size control reloads the head at 20 / 50 / 100, or everything.
 */
export default function TradeHistory({
  initialTrades,
  initialTotal,
  timeZone,
}: TradeHistoryProps) {
  const [trades, setTrades] = useState<Trade[]>(initialTrades);
  const [total, setTotal] = useState(initialTotal);
  const [pageSize, setPageSize] = useState<PageSize>(20);
  const [hasMore, setHasMore] = useState(initialTrades.length < initialTotal);
  const [loading, setLoading] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const limit = pageSize === "all" ? CHUNK : pageSize;
      const offset = trades.length;
      const result = await fetchTrades({ offset, limit });
      setTrades((prev) => {
        const seen = new Set(prev.map((t) => t.id));
        return [...prev, ...result.trades.filter((t) => !seen.has(t.id))];
      });
      setHasMore(result.hasMore);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [hasMore, trades.length, pageSize]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore();
      },
      { rootMargin: "400px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  async function changePageSize(next: PageSize) {
    if (next === pageSize || loading) return;
    setPageSize(next);
    setLoading(true);
    loadingRef.current = true;
    try {
      if (next === "all") {
        // Eagerly pull the whole journal in chunks for an explicit "All".
        let acc: Trade[] = [];
        let offset = 0;
        for (let guard = 0; guard < 200; guard++) {
          const result = await fetchTrades({ offset, limit: 500 });
          acc = [...acc, ...result.trades];
          offset += result.trades.length;
          if (!result.hasMore || result.trades.length === 0) break;
        }
        setTrades(acc);
        setHasMore(false);
      } else {
        const result = await fetchTrades({ offset: 0, limit: next });
        setTrades(result.trades);
        setHasMore(result.hasMore);
      }
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  function handleDeleted(id: number) {
    setTrades((prev) => prev.filter((trade) => trade.id !== id));
    setTotal((prev) => Math.max(0, prev - 1));
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <span className="spec-label-strong">Trade History · {total}</span>
        <div className="flex items-center gap-2">
          <span className="spec-label">Show</span>
          <div className="flex border border-hair">
            {[...PAGE_SIZES, "all" as const].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => void changePageSize(size)}
                data-active={pageSize === size}
                disabled={loading}
                className="min-h-8 border-l border-hair px-3 font-mono text-[10px] uppercase tracking-[0.12em] text-dim transition-colors first:border-l-0 data-[active=true]:bg-ink data-[active=true]:font-semibold data-[active=true]:text-page disabled:opacity-40"
              >
                {size === "all" ? "All" : size}
              </button>
            ))}
          </div>
        </div>
      </div>

      <TradeList
        trades={trades}
        showViewAllButton={false}
        showHeader={false}
        timeZone={timeZone}
        onDeleted={handleDeleted}
      />

      <div ref={sentinelRef} aria-hidden className="h-px" />
      {loading && (
        <p className="py-4 text-center spec-label">Loading more…</p>
      )}
      {!hasMore && trades.length > 0 && !loading && (
        <p className="py-4 text-center spec-label">End of history</p>
      )}
    </div>
  );
}
