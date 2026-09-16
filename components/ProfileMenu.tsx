"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { cn } from "cn";
import { whenIdle } from "@/lib/idle";
import { CircleUser } from "lucide-react";

// The drawer/dialog panel is heavy (base-ui) and only matters after a tap.
const loadProfileMenuPanel = () => import("@/components/ProfileMenuPanel");
const ProfileMenuPanel = dynamic(loadProfileMenuPanel, {
  ssr: false,
});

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
  // Stay mounted after the first open so the close transition can play out.
  const [mounted, setMounted] = useState(false);

  // Warm the panel chunk so the first tap animates immediately.
  useEffect(() => whenIdle(() => void loadProfileMenuPanel()), []);

  const show = () => {
    setOpen(true);
    setMounted(true);
  };

  const trigger =
    variant === "dock" ? (
      <button
        type="button"
        onClick={show}
        aria-label="Profile"
        className={cn(DOCK_ITEM, className)}
      >
        <CircleUser className="h-5 w-5" strokeWidth={1.5} />
        Profile
      </button>
    ) : (
      <button
        type="button"
        onClick={show}
        aria-label="Profile"
        title="Profile"
        className={cn(HEADER_ITEM, className)}
      >
        <CircleUser className="h-4 w-4" strokeWidth={1.5} />
      </button>
    );

  return (
    <>
      {trigger}
      {mounted && <ProfileMenuPanel open={open} onOpenChange={setOpen} />}
    </>
  );
}
