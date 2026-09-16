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
      // installed app. --sat is 0px in a normal browser tab (where Safari
      // already reserves that space), so the offset is a plain 24/16px there.
      offset={{ top: "calc(var(--sat) + 24px)" }}
      mobileOffset={{ top: "calc(var(--sat) + 16px)" }}
    />
  );
}
