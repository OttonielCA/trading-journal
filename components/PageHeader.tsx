"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "@/app/login/actions";
import ThemeToggle from "@/components/ThemeToggle";
import LocalClock from "@/components/LocalClock";

interface PageHeaderProps {
  title: string;
  backLink?: { href: string; label: string };
  /** Render the title as the lowercase brand wordmark instead of a spec title. */
  brand?: boolean;
}

export default function PageHeader({ title, backLink, brand }: PageHeaderProps) {
  const [compact, setCompact] = useState(false);
  const pathname = usePathname();

  const navLinks = [
    { href: "/", label: "Journal" },
    { href: "/trades", label: "Trades" },
    { href: "/analytics", label: "Analytics" },
  ];
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const y = window.scrollY;
      // Hysteresis: collapse only after clearly scrolling down, and expand
      // only when back near the top. A single threshold oscillates because
      // shrinking the header changes the page height mid-scroll.
      setCompact((prev) => (prev ? y > 8 : y > 72));
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <header
      className="sticky top-0 z-30 -mx-4 mb-6 border-b border-hair px-4 [overflow-anchor:none] [will-change:transform] before:absolute before:inset-0 before:-z-10 before:content-[''] before:bg-page/85 before:backdrop-blur-xl sm:mb-10"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div
        className={`flex items-center justify-between gap-3 transition-[padding] duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] ${
          compact ? "py-2.5" : "pt-4 pb-3"
        }`}
      >
        <div className="min-w-0">
          {backLink && (
            <div
              className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] ${
                compact
                  ? "grid-rows-[0fr] opacity-0"
                  : "grid-rows-[1fr] opacity-100"
              }`}
            >
              <div className="min-h-0">
                <Link
                  href={backLink.href}
                  className="mb-1 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-dim transition-colors hover:text-ink"
                >
                  <span aria-hidden>←</span> {backLink.label}
                </Link>
              </div>
            </div>
          )}
          <h1
            className={`${brand ? "wordmark" : "display-lg"} lowercase text-ink transition-[font-size] duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] ${
              compact
                ? "text-[15px]"
                : "text-[clamp(17px,calc(10vw_-_14px),30px)] sm:text-[44px]"
            }`}
          >
            <span className="text-dim">[</span>
            {title}
            <span className="text-dim">]</span>
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <nav className="mr-1 hidden items-center gap-3 sm:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${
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
          <form action={signOut}>
            <button
              type="submit"
              className="flex h-9 items-center border border-hair px-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-dim transition-colors hover:border-hair-strong hover:text-ink active:scale-[0.97]"
            >
              Exit
            </button>
          </form>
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
    </header>
  );
}
