"use client";

import { useEffect, useState } from "react";
import { cn } from "cn";
import { CircleUser, LogOut } from "lucide-react";
import { getAccountProfile, signOut } from "@/app/login/actions";
import { useIsMobile } from "@/hooks/use-mobile";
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

const DOCK_ITEM =
  "relative flex min-h-[3.75rem] flex-col items-center justify-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-dim transition-colors";

const HEADER_ITEM =
  "flex h-9 w-9 items-center justify-center border border-hair text-dim transition-colors hover:border-hair-strong hover:text-ink active:scale-[0.97]";

export default function ProfileMenu({
  variant,
  className,
}: {
  variant: "header" | "dock";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!open || email !== null) return;
    let cancelled = false;
    getAccountProfile()
      .then((profile) => {
        if (!cancelled) setEmail(profile.email);
      })
      .catch(() => {
        // Keep the placeholder; sign out still works.
      });
    return () => {
      cancelled = true;
    };
  }, [open, email]);

  const trigger =
    variant === "dock" ? (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Profile"
        className={cn(DOCK_ITEM, className)}
      >
        <CircleUser className="h-5 w-5" strokeWidth={1.5} />
        Profile
      </button>
    ) : (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Profile"
        title="Profile"
        className={cn(HEADER_ITEM, className)}
      >
        <CircleUser className="h-4 w-4" strokeWidth={1.5} />
      </button>
    );

  const panel = (
    <>
      <div className="flex items-center gap-3 px-5 py-5">
        <span
          aria-hidden
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink font-mono text-sm uppercase text-page"
        >
          {email ? email.charAt(0) : "·"}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm text-ink">{email ?? "Loading…"}</p>
          <p className="spec-label mt-0.5">Signed in</p>
        </div>
      </div>

      <form action={signOut} className="border-t border-hair px-5 py-4">
        <button type="submit" className="btn min-h-12 w-full">
          <LogOut className="h-4 w-4" strokeWidth={1.5} />
          Sign out
        </button>
      </form>
    </>
  );

  return (
    <>
      {trigger}
      {isMobile ? (
        <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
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
        <Dialog open={open} onOpenChange={setOpen}>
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
      )}
    </>
  );
}
