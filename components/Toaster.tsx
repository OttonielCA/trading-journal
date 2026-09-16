"use client";

import { useEffect, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { getTheme, THEME_EVENT, type SpecTheme } from "@/lib/theme";

export default function AppToaster() {
  const [theme, setTheme] = useState<SpecTheme>("dark");

  useEffect(() => {
    const sync = () => setTheme(getTheme());
    sync();
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);

  return (
    <Toaster
      theme={theme === "paper" ? "light" : "dark"}
      position="top-center"
      // Allow dismissing a toast by swiping it up, away from the top edge.
      swipeDirections={["top"]}
      // Keep top toasts clear of the iOS status bar / Dynamic Island in the
      // installed PWA, where viewport-fit=cover makes env() non-zero. In a
      // normal browser tab the inset is 0, so the gap is unchanged.
      offset={{ top: "calc(env(safe-area-inset-top, 0px) + 24px)" }}
      mobileOffset={{ top: "calc(env(safe-area-inset-top, 0px) + 16px)" }}
    />
  );
}
