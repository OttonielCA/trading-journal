"use client";

import dynamic from "next/dynamic";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { whenIdle } from "@/lib/idle";
import {
  fetchRecallEditorData,
  type RecallEditorData,
} from "@/app/recall-actions";

// The sheet (and its drawer/dialog chunk) is heavy and only matters after a
// tap, so keep it out of the initial bundle.
const loadRecallSheet = () => import("@/components/RecallSheet");
const RecallSheet = dynamic(loadRecallSheet, { ssr: false });

interface RecallSheetState {
  /** True once the sheet has been opened at least once (keeps it mounted). */
  mounted: boolean;
  /** Opens the sheet for today, or for an explicit `YYYY-MM-DD` to edit. */
  openRecall: (day?: string | null) => void;
  /**
   * Fetches a day's editor data ahead of opening, so the sheet can paint the
   * form on its first frame instead of flashing a loading state. Best-effort:
   * the sheet still fetches for real when it opens.
   */
  prefetchRecall: (day?: string | null) => void;
}

const RecallSheetContext = createContext<RecallSheetState | null>(null);

/** How long a prefetched day is considered fresh enough to reuse. */
const PREFETCH_TTL_MS = 10_000;

/**
 * Shared open state for the global daily-recall sheet. Lives in the `(app)`
 * layout so the dock's Log chooser, the home nudge and the History page can
 * all open the same sheet without prop-drilling.
 */
export function RecallSheetProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  // Snapshot of the prefetched payload for whoever is open, captured at open
  // time so the sheet can paint its first frame instead of a loading state.
  const [initialData, setInitialData] = useState<RecallEditorData | null>(null);

  // Prefetched editor data by day key ("today" or `YYYY-MM-DD`). Kept in refs
  // so a prefetch resolving never re-renders the tree on its own.
  const cacheRef = useRef(new Map<string, RecallEditorData>());
  const inFlightRef = useRef(new Set<string>());
  const fetchedAtRef = useRef(new Map<string, number>());

  const prefetchRecall = useCallback((next?: string | null) => {
    const target = typeof next === "string" && next ? next : null;
    const key = target ?? "today";
    if (inFlightRef.current.has(key)) return;
    const at = fetchedAtRef.current.get(key);
    if (at != null && Date.now() - at < PREFETCH_TTL_MS) return;

    inFlightRef.current.add(key);
    fetchRecallEditorData(target)
      .then((result) => {
        cacheRef.current.set(key, result);
        fetchedAtRef.current.set(key, Date.now());
      })
      .catch(() => {
        // Prefetch is an optimisation; the sheet's own fetch reports errors.
      })
      .finally(() => {
        inFlightRef.current.delete(key);
      });
  }, []);

  const openRecall = useCallback((next?: string | null) => {
    // Only a real day key is accepted; anything else means "today" (guards
    // against a raw event being passed where a day was expected).
    const target = typeof next === "string" && next ? next : null;
    setInitialData(cacheRef.current.get(target ?? "today") ?? null);
    setDay(typeof next === "string" ? next : null);
    setMounted(true);
    setOpen(true);
  }, []);

  // Warm the sheet chunk and today's data so the first tap opens fully formed.
  useEffect(
    () =>
      whenIdle(() => {
        void loadRecallSheet();
        prefetchRecall(null);
      }),
    [prefetchRecall]
  );

  const value = useMemo(
    () => ({ mounted, openRecall, prefetchRecall }),
    [mounted, openRecall, prefetchRecall]
  );

  return (
    <RecallSheetContext.Provider value={value}>
      {children}
      {mounted && (
        <RecallSheet
          open={open}
          onOpenChange={setOpen}
          day={day}
          initialData={initialData}
        />
      )}
    </RecallSheetContext.Provider>
  );
}

export function useRecallSheet(): RecallSheetState {
  const context = useContext(RecallSheetContext);
  if (!context) {
    throw new Error("useRecallSheet must be used within RecallSheetProvider");
  }
  return context;
}
