"use client";

import { useEffect } from "react";

/** Safety-net cadence for tabs that never lose focus. */
const REFRESH_INTERVAL_MS = 10 * 60 * 1000;

/**
 * Keeps the Supabase session warm while the app is open.
 *
 * The session lives in cookies the server reads, and the short-lived access
 * token is only refreshed when something asks for it. Backgrounded tabs and
 * installed PWAs throttle timers, so a session can sit untouched past its
 * expiry. Re-reading the session on focus / visibility / reconnect (plus a
 * slow interval) refreshes it before that happens, which also keeps the
 * refresh token rotating so a returning user is still signed in.
 *
 * The Supabase browser SDK (~280 kB) is imported lazily on the first refresh
 * signal so it never sits in the initial bundle; `proxy.ts` has already
 * refreshed the session server-side for the current page load.
 */
export default function SessionKeeper() {
  useEffect(() => {
    let disposed = false;

    const refresh = () => {
      void import("@/lib/supabase/client").then(
        ({ createSupabaseBrowserClient }) => {
          if (disposed) return;
          // `getSession` refreshes the access token when it's near expiry.
          void createSupabaseBrowserClient().auth.getSession();
        }
      );
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") refresh();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    const interval = window.setInterval(refresh, REFRESH_INTERVAL_MS);

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      window.clearInterval(interval);
    };
  }, []);

  return null;
}
