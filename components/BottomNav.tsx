"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ProfileMenu from "@/components/ProfileMenu";
import { useQuickLog } from "@/components/QuickLogController";
import { whenIdle } from "@/lib/idle";
import { BarChart3, BookOpen, List, Plus } from "lucide-react";

// The quick-log form and the log chooser are heavy and only matter after a
// tap, so keep them out of the initial bundle.
const loadQuickLogDrawer = () => import("@/components/QuickLogDrawer");
const QuickLogDrawer = dynamic(loadQuickLogDrawer, {
  ssr: false,
});

const loadLogChooserDrawer = () => import("@/components/LogChooserDrawer");
const LogChooserDrawer = dynamic(loadLogChooserDrawer, {
  ssr: false,
});

const itemBase =
  "relative flex min-h-[3.75rem] flex-col items-center justify-center gap-1 font-data text-[10px] uppercase tracking-[0.12em] transition-colors";

export default function BottomNav() {
  const {
    open: quickLogOpen,
    mounted: quickLogMounted,
    prefill,
    openQuickLog,
    setOpen: setQuickLogOpen,
  } = useQuickLog();
  const pathname = usePathname();
  const [chooserOpen, setChooserOpen] = useState(false);
  const [chooserMounted, setChooserMounted] = useState(false);

  // Warm the drawer chunks so the first tap animates immediately.
  useEffect(
    () =>
      whenIdle(() => {
        void loadQuickLogDrawer();
        void loadLogChooserDrawer();
      }),
    []
  );

  // The FAB asks which log to open; the chooser then drives quick-log or the
  // recall form directly.
  function openLogChooser() {
    setChooserMounted(true);
    setChooserOpen(true);
  }

  const historyActive =
    pathname === "/history" || pathname.startsWith("/history/");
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
          href="/history"
          className={`${itemBase} ${historyActive ? "text-ink" : "text-dim"}`}
        >
          {historyActive && (
            <span className="absolute inset-x-5 top-0 h-px bg-ink" aria-hidden />
          )}
          <List className="h-5 w-5" strokeWidth={1.5} />
          History
        </Link>

        <button
          type="button"
          onClick={openLogChooser}
          className={`${itemBase} text-ink`}
          aria-label="Log"
          aria-haspopup="dialog"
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
        <QuickLogDrawer
          open={quickLogOpen}
          onOpenChange={setQuickLogOpen}
          prefill={prefill}
        />
      )}

      {chooserMounted && (
        <LogChooserDrawer
          open={chooserOpen}
          onOpenChange={setChooserOpen}
          onPickTrade={() => openQuickLog()}
        />
      )}
    </nav>
  );
}
