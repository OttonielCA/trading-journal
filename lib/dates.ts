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

/** Cookie holding the viewer's IANA timezone, written by the boot script. */
export const TZ_COOKIE = "chrt-tz";

/** Normalize a `chrt-tz` cookie value (URL-encoded) to an IANA zone id. */
export function parseTimeZoneCookie(value: string | null | undefined): string {
  if (!value) return "UTC";
  try {
    return decodeURIComponent(value) || "UTC";
  } catch {
    return value || "UTC";
  }
}

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hours: number;
  minutes: number;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Wall-clock parts for an instant. When `timeZone` is given the parts are
 * computed in that IANA zone via `formatToParts` and assembled here, which
 * keeps output byte-identical between Node (SSR) and Safari (hydration) —
 * `Intl`'s locale-formatted strings differ (e.g. a U+202F narrow no-break
 * space before AM/PM) and trigger text-content hydration errors. Without a
 * `timeZone`, the runtime's local zone is used (client-only callers).
 */
function zonedParts(unixSeconds: number, timeZone?: string): ZonedParts {
  const date = new Date(unixSeconds * 1000);
  if (!timeZone) {
    return {
      year: date.getFullYear(),
      month: date.getMonth(),
      day: date.getDate(),
      hours: date.getHours(),
      minutes: date.getMinutes(),
    };
  }

  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const parts = fmt.formatToParts(date);
    const get = (type: string) => {
      const raw = parts.find((p) => p.type === type)?.value;
      const n = Number(raw);
      return Number.isFinite(n) ? n : NaN;
    };
    const year = get("year");
    const month = get("month");
    const day = get("day");
    const hours = get("hour");
    const minutes = get("minute");
    if ([year, month, day, hours, minutes].some(Number.isNaN)) {
      throw new Error("unparsable date parts");
    }
    return { year, month: month - 1, day, hours, minutes };
  } catch {
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth(),
      day: date.getUTCDate(),
      hours: date.getUTCHours(),
      minutes: date.getUTCMinutes(),
    };
  }
}

function formatClock(h24: number, minutes: number): string {
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${h12}:${pad(minutes)} ${suffix}`;
}

/** "Sep 7, 06:49 PM" */
export function formatTradeDateTime(
  unixSeconds: number,
  timeZone?: string
): string {
  const p = zonedParts(unixSeconds, timeZone);
  return `${MONTHS_SHORT[p.month]} ${p.day}, ${formatClock(p.hours, p.minutes)}`;
}

/** "Sep 7, 2026, 06:49 PM" */
export function formatTradeDateTimeLong(
  unixSeconds: number,
  timeZone?: string
): string {
  const p = zonedParts(unixSeconds, timeZone);
  return `${MONTHS_SHORT[p.month]} ${p.day}, ${p.year}, ${formatClock(
    p.hours,
    p.minutes
  )}`;
}

/** "2026-09-07T18:49" for a `datetime-local` input in the given/current zone. */
export function toLocalDatetimeInput(
  unixSeconds: number,
  timeZone?: string
): string {
  const p = zonedParts(unixSeconds, timeZone);
  return `${p.year}-${pad(p.month + 1)}-${pad(p.day)}T${pad(p.hours)}:${pad(
    p.minutes
  )}`;
}

/**
 * Parse a `datetime-local` value ("YYYY-MM-DDTHH:mm") as the viewer's LOCAL
 * time and return Unix seconds. Must run in the browser: a timezone-less
 * string resolves against the runtime's zone, and only the browser knows the
 * user's. Returns null for empty/invalid input.
 */
export function fromLocalDatetimeInput(value: string | null): number | null {
  if (!value) return null;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : null;
}

/**
 * The local calendar day an instant belongs to, as `"YYYY-MM-DD"`. This is the
 * key a daily recall is stored under, so it must match the day the trader was
 * living in — computed in `timeZone` (from the `chrt-tz` cookie) on the server,
 * or in the browser's own zone when omitted. Uses the same `zonedParts`
 * normalization as the other formatters, so SSR and hydration agree.
 */
export function localDayKey(unixSeconds: number, timeZone?: string): string {
  const p = zonedParts(unixSeconds, timeZone);
  return `${p.year}-${pad(p.month + 1)}-${pad(p.day)}`;
}

/**
 * `"YYYY-MM-DD"` for today in `timeZone`. Convenience wrapper used by pages
 * that need the current recall day without re-deriving it from an instant.
 */
export function todayDayKey(timeZone?: string, now: Date = new Date()): string {
  return localDayKey(Math.floor(now.getTime() / 1000), timeZone);
}

/**
 * Render a `"YYYY-MM-DD"` day key as `"Sep 7, 2026"` without constructing a
 * `Date` (which would reinterpret the value in the runtime's zone and can shift
 * the day by one). Returns the input unchanged if it can't be parsed.
 */
export function formatDayKey(dayKey: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey);
  if (!match) return dayKey;
  const month = Number(match[2]) - 1;
  const monthLabel = MONTHS_SHORT[month];
  if (monthLabel == null) return dayKey;
  return `${monthLabel} ${Number(match[3])}, ${match[1]}`;
}

/**
 * Unix seconds for the start of the current calendar day in `timeZone`.
 * Falls back to the runtime's local day when no valid zone is supplied.
 */
export function startOfDayInTimeZone(
  timeZone?: string,
  now: Date = new Date()
): number {
  if (!timeZone) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return Math.floor(d.getTime() / 1000);
  }

  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    const parts = fmt.formatToParts(now);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
    const year = get("year");
    const month = get("month");
    const day = get("day");
    const hours = get("hour");
    const minutes = get("minute");
    const seconds = get("second");
    if ([year, month, day, hours, minutes, seconds].some(Number.isNaN)) {
      throw new Error("unparsable date parts");
    }
    // The zone's offset at `now`: the same wall-clock read as UTC minus the
    // actual instant. Applied to local midnight, it yields the UTC instant.
    const offsetMs =
      Date.UTC(year, month - 1, day, hours, minutes, seconds) - now.getTime();
    const midnightMs = Date.UTC(year, month - 1, day, 0, 0, 0) - offsetMs;
    return Math.floor(midnightMs / 1000);
  } catch {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return Math.floor(d.getTime() / 1000);
  }
}
