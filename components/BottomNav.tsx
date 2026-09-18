"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ProfileMenu from "@/components/ProfileMenu";
import { whenIdle } from "@/lib/idle";
import { BarChart3, BookOpen, List, Plus } from "lucide-react";

// The quick-log form is heavy and only matters after a tap, so keep it out of
// the initial bundle.
const loadQuickLogDrawer = () => import("@/components/QuickLogDrawer");
const QuickLogDrawer = dynamic(loadQuickLogDrawer, {
  ssr: false,
});

const itemBase =
  "relative flex min-h-[3.75rem] flex-col items-center justify-center gap-1 font-data text-[10px] uppercase tracking-[0.12em] transition-colors";

export default function BottomNav() {
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  // Stay mounted after the first open so the close transition can play out.
  const [quickLogMounted, setQuickLogMounted] = useState(false);
  const pathname = usePathname();

  // Warm the drawer chunk so the first tap animates immediately.
  useEffect(() => whenIdle(() => void loadQuickLogDrawer()), []);

  const tradesActive = pathname === "/trades" || pathname.startsWith("/trades/");
  const journalActive = pathname === "/";
  const analyticsActive =
    pathname === "/analytics" || pathname.startsWith("/analytics/");

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-hair [will-change:transform] before:absolute before:inset-0 before:-z-10 before:content-[''] before:bg-page/90 before:backdrop-blur-xl sm:hidden"
      style={{
        // --sab is 0px in a browser tab and the home-indicator inset in the
        // installed app, so the dock reaches the bottom edge in both.
        paddingBottom: "var(--sab)",
        // Anchored as a shared element so the dock holds still while only the
        // page body crossfades during navigation.
        viewTransitionName: "bottom-dock",
      }}
    >
      <div className="grid grid-cols-5 items-stretch">
        <Link
          href="/"
          className={`${itemBase} ${journalActive ? "text-ink" : "text-dim"}`}
        >
          {journalActive && (
            <span className="absolute inset-x-5 top-0 h-px bg-ink" aria-hidden />
          )}
          <BookOpen className="h-5 w-5" strokeWidth={1.5} />
          Journal
        </Link>

        <Link
          href="/trades"
          className={`${itemBase} ${tradesActive ? "text-ink" : "text-dim"}`}
        >
          {tradesActive && (
            <span className="absolute inset-x-5 top-0 h-px bg-ink" aria-hidden />
          )}
          <List className="h-5 w-5" strokeWidth={1.5} />
          Trades
        </Link>

        <button
          type="button"
          onClick={() => {
            setQuickLogOpen(true);
            setQuickLogMounted(true);
          }}
          className={`${itemBase} text-ink`}
          aria-label="Log trade"
        >
          <span className="flex h-11 w-11 -translate-y-3 items-center justify-center rounded-full bg-ink text-page shadow-[0_6px_20px_rgba(0,0,0,0.45)] active:scale-95 transition-transform">
            <Plus className="h-5 w-5" strokeWidth={2.25} />
          </span>
          <span className="-mt-2.5">Log</span>
        </button>

        <Link
          href="/analytics"
          className={`${itemBase} ${analyticsActive ? "text-ink" : "text-dim"}`}
        >
          {analyticsActive && (
            <span className="absolute inset-x-5 top-0 h-px bg-ink" aria-hidden />
          )}
          <BarChart3 className="h-5 w-5" strokeWidth={1.5} />
          Analytics
        </Link>

        <ProfileMenu variant="dock" />
      </div>

      {quickLogMounted && (
        <QuickLogDrawer open={quickLogOpen} onOpenChange={setQuickLogOpen} />
      )}
    </nav>
  );
}
