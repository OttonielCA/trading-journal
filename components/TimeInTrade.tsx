"use client";

import { useEffect, useState } from "react";
import { formatDuration } from "@/components/analytics/format";

/** Ticking "time since" label. Renders "—" until mounted (hydration-safe). */
export default function TimeInTrade({ since }: { since: number }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  if (now == null) return <span>—</span>;
  return <span>{formatDuration(Math.max(0, now - since * 1000))}</span>;
}
