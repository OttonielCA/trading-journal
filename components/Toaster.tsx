"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { getTheme, THEME_EVENT, type SpecTheme } from "@/lib/theme";

// Sonner (~37 kB) is only needed once a toast fires; sonner queues toasts
// raised before the chunk resolves, so nothing is dropped.
const Toaster = dynamic(
  () => import("@/components/ui/sonner").then((mod) => mod.Toaster),
  { ssr: false }
);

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
