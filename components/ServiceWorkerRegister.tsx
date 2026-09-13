"use client";

import { useEffect } from "react";

/**
 * Registers the pass-through service worker that unlocks Chromium's
 * `beforeinstallprompt` event (see `public/sw.js`). Skipped in development so
 * it never interferes with HMR.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Install prompts degrade to the manual browser menu; not fatal.
      });
    };

    if (document.readyState === "complete") {
      register();
      return;
    }
    window.addEventListener("load", register);
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
