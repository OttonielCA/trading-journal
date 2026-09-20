"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { TradePrefill } from "@/lib/personalization";

interface QuickLogState {
  open: boolean;
  /** True once the drawer has been opened at least once (keeps it mounted). */
  mounted: boolean;
  prefill: TradePrefill | null;
  /** Opens the quick-log drawer, optionally prefilled ("Log again"). */
  openQuickLog: (prefill?: TradePrefill | null) => void;
  setOpen: (open: boolean) => void;
}

const QuickLogContext = createContext<QuickLogState | null>(null);

/**
 * Shared open/prefill state for the global quick-log drawer. Lives in the
 * `(app)` layout so both the bottom dock and any "Log again" button can drive
 * the same drawer without prop-drilling.
 */
export function QuickLogProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [prefill, setPrefill] = useState<TradePrefill | null>(null);

  const openQuickLog = useCallback((next?: TradePrefill | null) => {
    setPrefill(next ?? null);
    setMounted(true);
    setOpen(true);
  }, []);

  const value = useMemo(
    () => ({ open, mounted, prefill, openQuickLog, setOpen }),
    [open, mounted, prefill, openQuickLog]
  );

  return (
    <QuickLogContext.Provider value={value}>{children}</QuickLogContext.Provider>
  );
}

export function useQuickLog(): QuickLogState {
  const context = useContext(QuickLogContext);
  if (!context) {
    throw new Error("useQuickLog must be used within QuickLogProvider");
  }
  return context;
}
