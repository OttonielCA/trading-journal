const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * Deterministic date formatting for trade timestamps. Intl-based formatters
 * (toLocaleDateString) produce different whitespace between Node (SSR) and
 * Safari (hydration) — e.g. a U+202F narrow no-break space before AM/PM —
 * which triggers text-content hydration errors in client components.
 * These helpers keep SSR and client output byte-identical.
 */
function formatClock(d: Date): string {
  const h24 = d.getHours();
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${h12}:${minutes} ${suffix}`;
}

/** "Sep 7, 06:49 PM" */
export function formatTradeDateTime(unixSeconds: number): string {
  const d = new Date(unixSeconds * 1000);
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${formatClock(d)}`;
}

/** "Sep 7, 2026, 06:49 PM" */
export function formatTradeDateTimeLong(unixSeconds: number): string {
  const d = new Date(unixSeconds * 1000);
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}, ${formatClock(d)}`;
}
