"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Wordmark from "@/components/Wordmark";

const EXIT_MS = 520;
const READY_MS = 900;

/**
 * Post-onboarding greeting. Lives on its own route, so the journal is not
 * mounted until the user taps through. The entrance animations live in the
 * `.welcome-*` block of globals.css.
 *
 * A tap (or Enter/Space) plays the exit and only then navigates to the app.
 * Taps are ignored for the first moment so the tap that submitted the last
 * onboarding step can't skip it instantly.
 */
export default function WelcomeGreeting({ name }: { name?: string | null }) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const [ready, setReady] = useState(false);
  const exiting = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), READY_MS);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const continueToApp = useCallback(() => {
    if (exiting.current || !ready) return;
    exiting.current = true;
    setLeaving(true);
    window.setTimeout(() => router.push("/"), EXIT_MS);
  }, [ready, router]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        continueToApp();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [continueToApp]);

  return (
    <div
      className="welcome-overlay fixed inset-0 z-[100] flex cursor-pointer items-center justify-center overflow-hidden bg-page text-ink"
      data-leaving={leaving}
      role="button"
      tabIndex={0}
      aria-label="Continue to chrt"
      onClick={continueToApp}
    >
      {/* Corner registration marks. */}
      <span
        aria-hidden
        className="welcome-rise absolute left-4 top-4 h-4 w-4 border-l border-t border-hair-strong"
      />
      <span
        aria-hidden
        className="welcome-rise absolute right-4 top-4 h-4 w-4 border-r border-t border-hair-strong"
      />
      <span
        aria-hidden
        className="welcome-rise absolute bottom-4 left-4 h-4 w-4 border-b border-l border-hair-strong"
      />
      <span
        aria-hidden
        className="welcome-rise absolute bottom-4 right-4 h-4 w-4 border-b border-r border-hair-strong"
      />

      {/* One-off scan sweep. */}
      <span
        aria-hidden
        className="welcome-scan pointer-events-none absolute inset-x-0 top-1/2 h-px bg-hair-strong"
      />

      <div className="welcome-stage relative flex w-full max-w-lg flex-col items-center px-6 text-center">
        <p className="welcome-brand text-[clamp(3rem,18vw,7rem)] leading-none text-ink">
          <Wordmark />
        </p>

        <span
          aria-hidden
          className="welcome-line mt-8 block h-px w-40 bg-hair-strong sm:w-56"
        />

        <p className="welcome-rise mt-8 text-lg text-ink" data-delay="1">
          {name ? `Welcome, ${name}.` : "Welcome."}
        </p>
        <p className="welcome-rise spec-label mt-3" data-delay="2">
          Your journal is ready
        </p>
      </div>

      <div className="absolute inset-x-0 bottom-0">
        <div className="h-px w-full bg-hair" />
        <p
          className="welcome-rise spec-label px-4 py-4 text-center"
          data-delay="3"
        >
          <span className="welcome-pulse inline-block">Tap to continue</span>
        </p>
      </div>
    </div>
  );
}
