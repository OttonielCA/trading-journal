"use client";

import { useEffect, useState } from "react";
import { cn } from "cn";
import { Download, Share, X } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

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

function Step({
  index,
  children,
}: {
  index: number;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border border-hair font-mono text-[10px] text-dim">
        {index}
      </span>
      <span className="min-w-0 text-sm leading-relaxed text-ink">
        {children}
      </span>
    </li>
  );
}

export default function PwaInstallPrompt() {
  const isMobile = useIsMobile();
  const [dismissed, setDismissed] = useState(true);
  const [platform, setPlatform] = useState<Platform>("other");
  const [installed, setInstalled] = useState(false);
  const [open, setOpen] = useState(false);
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
        onClick={() => setOpen(true)}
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

      <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
        <DrawerContent className="border-t border-hair bg-panel text-ink">
          <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
            <span className="spec-label-strong">Install</span>
            <DrawerTitle className="display-md mt-1 text-lg text-ink">
              Get chrt on your phone
            </DrawerTitle>
            <DrawerDescription className="mt-1 text-sm text-dim">
              chrt works best installed as an app rather than in the mobile
              browser — full screen, no browser bars, and your own home-screen
              icon.
            </DrawerDescription>
          </DrawerHeader>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <div className="border border-hair-strong px-4 py-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink">
                Warning
              </p>
              <p className="mt-1 text-sm text-dim">
                The mobile browser version is a fallback. Installed as a PWA,
                chrt launches like a native app without the address bar.
              </p>
            </div>

            {platform === "ios" ? (
              <div>
                <p className="spec-label mb-3">On iPhone / iPad</p>
                <ol className="space-y-3">
                  <Step index={1}>
                    Open chrt in <span className="text-ink">Safari</span>.
                    Installing is not supported from Chrome or other browsers on
                    iOS.
                  </Step>
                  <Step index={2}>
                    Tap the <Share className="inline h-3.5 w-3.5" strokeWidth={1.5} />{" "}
                    <span className="text-ink">Share</span> button in the toolbar.
                  </Step>
                  <Step index={3}>
                    Scroll down and tap{" "}
                    <span className="text-ink">Add to Home Screen</span>.
                  </Step>
                  <Step index={4}>
                    Tap <span className="text-ink">Add</span>. Launch chrt from
                    your home screen from then on.
                  </Step>
                </ol>
              </div>
            ) : (
              <div>
                <p className="spec-label mb-3">
                  {platform === "android" ? "On Android" : "On your device"}
                </p>
                <ol className="space-y-3">
                  {platform === "android" && (
                    <Step index={1}>
                      Tap{" "}
                      <span className="text-ink">Install app</span> below, or
                      open Chrome&rsquo;s menu.
                    </Step>
                  )}
                  <Step index={platform === "android" ? 2 : 1}>
                    Open the browser menu (Chrome:{" "}
                    <span className="text-ink">⋮</span>, top right).
                  </Step>
                  <Step index={platform === "android" ? 3 : 2}>
                    Tap <span className="text-ink">Add to Home screen</span> or{" "}
                    <span className="text-ink">Install app</span>.
                  </Step>
                  <Step index={platform === "android" ? 4 : 3}>
                    Confirm, then launch chrt from your home screen.
                  </Step>
                </ol>
              </div>
            )}
          </div>

          <DrawerFooter className="flex-row gap-2.5 border-t border-hair px-5 py-4">
            {canPrompt && (
              <button
                type="button"
                onClick={handleInstall}
                className="btn btn-primary min-h-12 flex-1"
              >
                <Download className="h-4 w-4" strokeWidth={1.5} />
                Install app
              </button>
            )}
            <button
              type="button"
              onClick={dismiss}
              className={cn("btn min-h-12", canPrompt ? "flex-1" : "w-full")}
            >
              {canPrompt ? "Not now" : "Got it"}
            </button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}
