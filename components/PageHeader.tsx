"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";
import LocalClock from "@/components/LocalClock";
import ProfileMenu from "@/components/ProfileMenu";
import Wordmark from "@/components/Wordmark";

const NAV_LINKS = [
  { href: "/", label: "Journal" },
  { href: "/history", label: "History" },
  { href: "/analytics", label: "Analytics" },
];

/**
 * Persistent app-shell header. Lives in the root layout (not inside a page), so
 * it mounts once and never re-renders or animates when routes change — it is
 * deliberately separate from the page. Always the `[chrt]` wordmark.
 */
export default function PageHeader() {
  const [compact, setCompact] = useState(false);
  const pathname = usePathname();
  const compactRef = useRef(false);

  useEffect(() => {
    let raf = 0;
    let lastY = Math.max(0, window.scrollY);
    // Ignore scroll for a beat after a toggle: the height change itself moves
    // the scroll position, which would otherwise re-trigger the toggle and
    // make the header bounce near the top.
    let cooldownUntil = 0;

    const apply = (next: boolean) => {
      compactRef.current = next;
      cooldownUntil = Date.now() + 250;
      setCompact(next);
    };

    const update = (initial = false) => {
      raf = 0;
      // Clamp so iOS overscroll (negative scrollY) can't flip the state.
      const y = Math.max(0, window.scrollY);

      if (initial) {
        lastY = y;
        apply(y > 72);
        return;
      }

      const goingUp = y < lastY;
      const goingDown = y > lastY;
      lastY = y;

      if (Date.now() < cooldownUntil) return;

      if (compactRef.current) {
        // Collapsed: expand only right at the top while moving upward.
        if (goingUp && y <= 8) apply(false);
      } else if (goingDown && y > 72) {
        apply(true);
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(() => update(false));
    };

    update(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header
      className="sticky top-0 z-30 mb-6 border-b border-hair [overflow-anchor:none] [will-change:transform] before:absolute before:inset-0 before:-z-10 before:content-[''] before:bg-page/85 before:backdrop-blur-xl sm:mb-10"
      style={{
        // --sat is 0px in a browser tab and env(safe-area-inset-top) in the
        // installed app, so the header sits flush to the top in both.
        paddingTop: "var(--sat)",
        // Kept as a shared element so the header holds perfectly still while
        // the page content crossfades during navigation.
        viewTransitionName: "site-header",
      }}
    >
      <div className="mx-auto max-w-5xl px-4 xl:max-w-6xl 2xl:max-w-7xl">
        <div
          className={`flex items-center justify-between gap-3 transition-[padding] duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] ${
            compact ? "py-2.5" : "pt-4 pb-3"
          }`}
        >
          <div className="min-w-0">
            <h1
              className={`text-ink transition-[font-size] duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] ${
                compact
                  ? "text-[15px]"
                  : "text-[clamp(17px,calc(10vw_-_14px),30px)] sm:text-[44px]"
              }`}
            >
              <Wordmark />
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Page links stay on the right, vertically centered with the
                theme/profile controls. */}
            <nav className="mr-1 hidden items-center gap-3 sm:flex">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`font-data text-[10px] uppercase tracking-[0.14em] transition-colors ${
                    isActive(link.href)
                      ? "text-ink"
                      : "text-dim hover:text-ink"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <ThemeToggle />
            <ProfileMenu variant="header" className="hidden sm:flex" />
          </div>
        </div>

        <div
          className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] ${
            compact ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
          }`}
        >
          <div className="min-h-0">
            <div className="pb-3">
              <LocalClock />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
