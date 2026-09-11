"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/login/actions";
import { BookOpen, List, LogOut, Plus } from "lucide-react";

const itemBase =
  "relative flex min-h-[3.75rem] flex-col items-center justify-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors";

export default function BottomNav() {
  const pathname = usePathname();
  const tradesActive = pathname === "/trades" || pathname.startsWith("/trades/");
  const journalActive = pathname === "/";

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-hair bg-page/90 backdrop-blur-xl sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="grid grid-cols-4 items-stretch">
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

        <Link href="/#log" className={`${itemBase} text-ink`} aria-label="Log trade">
          <span className="flex h-11 w-11 -translate-y-3 items-center justify-center rounded-full bg-ink text-page shadow-[0_6px_20px_rgba(0,0,0,0.45)] active:scale-95 transition-transform">
            <Plus className="h-5 w-5" strokeWidth={2.25} />
          </span>
          <span className="-mt-2.5">Log</span>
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

        <form action={signOut} className="contents">
          <button type="submit" className={`${itemBase} text-dim`}>
            <LogOut className="h-5 w-5" strokeWidth={1.5} />
            Sign out
          </button>
        </form>
      </div>
    </nav>
  );
}
