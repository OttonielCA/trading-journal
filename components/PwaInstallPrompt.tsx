"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { whenIdle } from "@/lib/idle";

// The guide drawer is heavy (base-ui) and only matters after a tap.
const loadPwaInstallGuide = () => import("@/components/PwaInstallGuide");
const PwaInstallGuide = dynamic(loadPwaInstallGuide, {
  ssr: false,
});

const DISMISS_KEY = "chrt-pwa-prompt";

type Platform = "ios" | "android" | "other";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent;
  // iPadOS 13+ reports as "Macintosh" but exposes touch points.
  const isIpad =
    /Macintosh/.test(ua) &&
    typeof navigator.maxTouchPoints === "number" &&
    navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || isIpad) return "ios";
  if (/Android/.test(ua)) return "android";
  return "other";
}

/** True when the page is already running as an installed PWA. */
function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const iosStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return (
    iosStandalone ||
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches
  );
}

export default function PwaInstallPrompt() {
  const isMobile = useIsMobile();
  const [dismissed, setDismissed] = useState(true);
  const [platform, setPlatform] = useState<Platform>("other");
  const [installed, setInstalled] = useState(false);
  const [open, setOpen] = useState(false);
  // Stay mounted after the first open so the close transition can play out.
  const [guideMounted, setGuideMounted] = useState(false);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null
  );

  // Resolve platform + prior dismissal after mount (SSR renders nothing).
  useEffect(() => {
    const sync = () => {
      setPlatform(detectPlatform());
      setInstalled(isStandalone());
      try {
        setDismissed(localStorage.getItem(DISMISS_KEY) === "dismissed");
      } catch {
        setDismissed(false);
      }
    };
    sync();
  }, []);

  // Warm the guide chunk so the first tap animates immediately.
  useEffect(() => whenIdle(() => void loadPwaInstallGuide()), []);

  // Capture Chromium's install event for a one-tap Android install.
  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setOpen(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = () => {
    setOpen(false);
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "dismissed");
    } catch {
      // Storage unavailable (private mode); the banner returns next visit.
    }
  };

  const handleInstall = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === "accepted") {
      setInstalled(true);
      setOpen(false);
    }
    setDeferred(null);
  };

  const visible = isMobile && !installed && !dismissed;
  if (!visible) return null;

  const canPrompt = platform === "android" && deferred !== null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setGuideMounted(true);
        }}
        className="fixed inset-x-0 z-30 flex items-center gap-3 border-b border-hair-strong bg-panel px-4 py-3 text-left sm:hidden"
        style={{ top: "env(safe-area-inset-top)" }}
      >
        <Download className="h-4 w-4 shrink-0 text-ink" strokeWidth={1.5} />
        <span className="min-w-0 flex-1">
          <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-dim">
            Best as an app
          </span>
          <span className="mt-0.5 block truncate text-sm text-ink">
            Install chrt for the full experience
          </span>
        </span>
        <span
          role="button"
          tabIndex={0}
          aria-label="Dismiss install prompt"
          onClick={(event) => {
            event.stopPropagation();
            dismiss();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.stopPropagation();
              dismiss();
            }
          }}
          className="flex h-8 w-8 shrink-0 items-center justify-center text-dim transition-colors hover:text-ink"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </span>
      </button>

      {guideMounted && (
        <PwaInstallGuide
          open={open}
          onOpenChange={setOpen}
          platform={platform}
          canPrompt={canPrompt}
          onInstall={handleInstall}
          onDismiss={dismiss}
        />
      )}
    </>
  );
}
