"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/login/actions";

function JournalIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z" />
      <path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z" />
    </svg>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className={className}
      aria-hidden
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function TradesIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      className={className}
      aria-hidden
    >
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" strokeWidth="2.5" />
    </svg>
  );
}

function LogoutIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M15 16l4-4-4-4" />
      <path d="M9 12h10" />
    </svg>
  );
}

const itemBase =
  "flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium uppercase tracking-wider transition-colors";

export default function BottomNav() {
  const pathname = usePathname();
  const tradesActive =
    pathname === "/trades" || pathname.startsWith("/trades/");
  const journalActive = pathname === "/";

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/20 bg-black sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="grid grid-cols-4 items-stretch">
        <Link
          href="/"
          className={`${itemBase} ${journalActive ? "text-white" : "text-white/45"}`}
        >
          <JournalIcon className="h-5 w-5" />
          Journal
        </Link>
        <Link
          href="/#log"
          className={`${itemBase} text-white/70`}
          aria-label="Log trade"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/40">
            <PlusIcon className="h-4 w-4" />
          </span>
          Log
        </Link>
        <Link
          href="/trades"
          className={`${itemBase} ${tradesActive ? "text-white" : "text-white/45"}`}
        >
          <TradesIcon className="h-5 w-5" />
          Trades
        </Link>
        <form action={signOut} className="contents">
          <button type="submit" className={`${itemBase} text-white/45`}>
            <LogoutIcon className="h-5 w-5" />
            Sign out
          </button>
        </form>
      </div>
    </nav>
  );
}
