"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, Settings } from "lucide-react";
import { getAccountProfile, signOut } from "@/app/(auth)/login/actions";
import { useIsMobile } from "@/hooks/use-mobile";
import { useDeferredOpen } from "@/hooks/use-deferred-open";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

/**
 * The profile panel body, split out of `ProfileMenu` and loaded on demand so
 * the base-ui drawer/dialog (and its ~240 kB chunk) never enters the initial
 * bundle. Rendered only after the trigger is first tapped.
 */
export default function ProfileMenuPanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [email, setEmail] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const isMobile = useIsMobile();
  // Mount closed first so the lazy panel's enter animation plays on first tap.
  const panelOpen = useDeferredOpen(open);

  useEffect(() => {
    if (!open || email !== null) return;
    let cancelled = false;
    getAccountProfile()
      .then((profile) => {
        if (cancelled) return;
        setEmail(profile.email);
        setName(profile.name);
      })
      .catch(() => {
        // Keep the placeholder; sign out still works.
      });
    return () => {
      cancelled = true;
    };
  }, [open, email]);

  const panel = (
    <>
      <div className="flex items-center gap-3 px-5 py-5">
        <span
          aria-hidden
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink font-data text-sm uppercase text-page"
        >
          {(name ?? email)?.charAt(0) ?? "·"}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm text-ink">{name ?? email ?? "Loading…"}</p>
          <p className="spec-label mt-0.5 truncate">
            {name ? email : "Signed in"}
          </p>
        </div>
      </div>

      <div className="border-t border-hair px-5 py-4">
        <Link
          href="/settings"
          onClick={() => onOpenChange(false)}
          className="btn min-h-12 w-full"
        >
          <Settings className="h-4 w-4" strokeWidth={1.5} />
          Settings
        </Link>
      </div>

      <form action={signOut} className="border-t border-hair px-5 py-4">
        <button type="submit" className="btn min-h-12 w-full">
          <LogOut className="h-4 w-4" strokeWidth={1.5} />
          Sign out
        </button>
      </form>
    </>
  );

  return isMobile ? (
    <Drawer open={panelOpen} onOpenChange={onOpenChange} showSwipeHandle>
      <DrawerContent className="border-t border-hair bg-panel text-ink">
        <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
          <span className="spec-label-strong">Account</span>
          <DrawerTitle className="display-md mt-1 text-lg text-ink">
            Profile
          </DrawerTitle>
          <DrawerDescription className="sr-only">
            Your account details and sign out
          </DrawerDescription>
        </DrawerHeader>
        {panel}
      </DrawerContent>
    </Drawer>
  ) : (
    <Dialog open={panelOpen} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 border border-hair bg-panel p-0 sm:max-w-md">
        <DialogHeader className="border-b border-hair px-5 py-4 text-left">
          <span className="spec-label-strong">Account</span>
          <DialogTitle className="display-md mt-1 text-lg text-ink">
            Profile
          </DialogTitle>
          <DialogDescription className="sr-only">
            Your account details and sign out
          </DialogDescription>
        </DialogHeader>
        {panel}
      </DialogContent>
    </Dialog>
  );
}
