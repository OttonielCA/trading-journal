export function signedMoney(n: number, digits = 2): string {
  const sign = n > 0 ? "+" : n < 0 ? "-" : "";
  return `${sign}$${Math.abs(n).toFixed(digits)}`;
}

/**
 * Short, bounded money label for cramped surfaces (calendar day cells, panel
 * meta). Max ~6 chars incl. sign/currency. Exact figures belong in tooltips.
 */
export function compactMoney(n: number): string {
  const sign = n > 0 ? "+" : n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (a < 1_000) return `${sign}$${Math.round(a)}`;
  if (a < 10_000) return `${sign}$${(a / 1_000).toFixed(1)}K`;
  if (a < 1_000_000) return `${sign}$${Math.round(a / 1_000)}K`;
  if (a < 1_000_000_000) return `${sign}$${(a / 1_000_000).toFixed(1)}M`;
  return `${sign}$${(a / 1_000_000_000).toFixed(1)}B`;
}

export function pct(n: number, digits = 1): string {
  return `${(n * 100).toFixed(digits)}%`;
}

/**
 * Instrument prices quote in 2 decimals (indices, crypto) or up to 5 (forex,
 * metals). Render at least 2 and the stored precision beyond that, trimming
 * trailing zeros: 2650 -> "2650.00", 1.0850 -> "1.085", 1.08554 -> "1.08554".
 */
export function formatPrice(n: number): string {
  return n.toFixed(5).replace(/(\.\d{2}\d*?)0+$/, "$1");
}

export function pnlColor(n: number | null | undefined): string {
  if (n == null) return "text-dim";
  return n > 0 ? "text-gain" : n < 0 ? "text-loss" : "text-be";
}

export function formatR(r: number | null, digits = 2): string {
  if (r == null) return "—";
  return `${r > 0 ? "+" : ""}${r.toFixed(digits)}R`;
}

export function formatFactor(f: number | null): string {
  return f == null ? "—" : f.toFixed(2);
}

export function formatDuration(ms: number | null): string {
  if (ms == null) return "—";
  const minutes = ms / 60000;
  if (minutes < 60) return `${minutes.toFixed(0)}m`;
  const hours = minutes / 60;
  if (hours < 24) return `${hours.toFixed(1)}h`;
  return `${(hours / 24).toFixed(1)}d`;
}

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

const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "YYYY-MM-DD" -> "Sep 7, 2026" */
export function formatDayLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${MONTHS_SHORT[(m || 1) - 1]} ${d}, ${y}`;
}

/** "YYYY-MM-DD" -> "Fri" */
export function formatDayWeekday(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return WEEKDAYS_SHORT[new Date(y, (m || 1) - 1, d || 1).getDay()];
}

/** "YYYY-MM" -> "Sep 2026" */
export function formatMonthLabel(year: number, month: number): string {
  return `${MONTHS_SHORT[month]} ${year}`;
}

