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
    <Toaster theme={theme === "paper" ? "light" : "dark"} position="top-center" />
  );
}
