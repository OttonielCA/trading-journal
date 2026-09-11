"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { applyTheme, getTheme, THEME_EVENT, type SpecTheme } from "@/lib/theme";

export default function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<SpecTheme>("dark");

  useEffect(() => {
    const sync = () => setTheme(getTheme());
    sync();
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);

  const next: SpecTheme = theme === "paper" ? "dark" : "paper";

  return (
    <button
      type="button"
      onClick={() => applyTheme(next)}
      aria-label={theme === "paper" ? "Switch to dark" : "Switch to white"}
      className={`flex h-9 w-9 items-center justify-center border border-hair text-dim transition-colors hover:border-hair-strong hover:text-ink active:scale-[0.97] ${className ?? ""}`}
    >
      {theme === "paper" ? (
        <Moon className="h-4 w-4" strokeWidth={1.5} />
      ) : (
        <Sun className="h-4 w-4" strokeWidth={1.5} />
      )}
    </button>
  );
}
