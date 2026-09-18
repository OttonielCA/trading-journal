"use client";

import { cn } from "cn";
import { Download, Share } from "lucide-react";
import { useDeferredOpen } from "@/hooks/use-deferred-open";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

type Platform = "ios" | "android" | "other";

function Step({
  index,
  children,
}: {
  index: number;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border border-hair font-data text-[10px] text-dim">
        {index}
      </span>
      <span className="min-w-0 text-sm leading-relaxed text-ink">
        {children}
      </span>
    </li>
  );
}

/**
 * The install-guide drawer, split out of `PwaInstallPrompt` and loaded on
 * demand so the base-ui drawer stays out of the initial bundle. Rendered only
 * after the banner is first tapped.
 */
export default function PwaInstallGuide({
  open,
  onOpenChange,
  platform,
  canPrompt,
  onInstall,
  onDismiss,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  platform: Platform;
  canPrompt: boolean;
  onInstall: () => void;
  onDismiss: () => void;
}) {
  // Mount closed first so the lazy drawer's slide-in plays on the first tap.
  const drawerOpen = useDeferredOpen(open);

  return (
    <Drawer open={drawerOpen} onOpenChange={onOpenChange} showSwipeHandle>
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
            <p className="font-data text-[10px] uppercase tracking-[0.14em] text-ink">
              Warning
            </p>
            <p className="mt-1 text-sm text-dim">
              The mobile browser version is a fallback. Installed as a PWA, chrt
              launches like a native app without the address bar.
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
                    Tap <span className="text-ink">Install app</span> below, or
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
              onClick={onInstall}
              className="btn btn-primary min-h-12 flex-1"
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              Install app
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className={cn("btn min-h-12", canPrompt ? "flex-1" : "w-full")}
          >
            {canPrompt ? "Not now" : "Got it"}
          </button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
