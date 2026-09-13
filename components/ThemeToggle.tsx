"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import {
  getMode,
  nextMode,
  setMode,
  THEME_EVENT,
  type ThemeMode,
} from "@/lib/theme";

const NEXT_LABEL: Record<ThemeMode, string> = {
  dark: "light",
  light: "system",
  system: "dark",
};

export default function ThemeToggle({ className }: { className?: string }) {
  const [mode, setLocalMode] = useState<ThemeMode>("system");

  useEffect(() => {
    const sync = () => setLocalMode(getMode());
    sync();
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);

  const Icon = mode === "light" ? Sun : mode === "system" ? Monitor : Moon;

  return (
    <button
      type="button"
      onClick={() => setMode(nextMode(mode))}
      aria-label={`Theme: ${mode}. Switch to ${NEXT_LABEL[mode]}.`}
      title={`Theme: ${mode}`}
      className={`flex h-9 w-9 items-center justify-center border border-hair text-dim transition-colors hover:border-hair-strong hover:text-ink active:scale-[0.97] ${className ?? ""}`}
    >
      <Icon className="h-4 w-4" strokeWidth={1.5} />
    </button>
  );
}
