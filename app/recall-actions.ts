"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import {
  getDailyRecall,
  getDayStats,
  upsertDailyRecall,
  deleteDailyRecall as deleteDailyRecallRow,
  type DailyRecall,
  type DailyRecallPatch,
} from "@/lib/db";
import { localDayKey, TZ_COOKIE, parseTimeZoneCookie } from "@/lib/dates";
import { cookies } from "next/headers";

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Resolve the day a recall write targets. When the client names a day (editing
 * a past recall) it must be a plain `YYYY-MM-DD`; otherwise the day is derived
 * server-side from now + the `chrt-tz` cookie, so the common "today" path can't
 * be spoofed into an arbitrary date.
 */
function resolveDay(targetDay: string | null | undefined, nowSeconds: number, timeZone: string): string {
  return typeof targetDay === "string" && DAY_KEY.test(targetDay)
    ? targetDay
    : localDayKey(nowSeconds, timeZone);
}

/** Cap each list and each string so a runaway paste can't bloat a row. */
const MAX_ENTRIES = 10;
const MAX_ENTRY_LEN = 240;
const MAX_TEXT_LEN = 4000;

export interface SaveDailyRecallInput {
  wins: string[];
  mistakes: string[];
  tomorrow?: string | null;
  lesson?: string | null;
  journal?: string | null;
  emotion?: string | null;
  discipline_grade?: number | null;
}

/** Trim, drop blanks, cap length and count. Returns [] for anything else. */
function cleanList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim().slice(0, MAX_ENTRY_LEN);
    if (!trimmed) continue;
    out.push(trimmed);
    if (out.length >= MAX_ENTRIES) break;
  }
  return out;
}

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, MAX_TEXT_LEN);
  return trimmed || null;
}

function revalidateRecalls() {
  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/analytics");
}

/**
 * Saves (or overwrites) the signed-in user's recall. With no `targetDay` the
 * day is today, resolved server-side from the browser-supplied instant and the
 * `chrt-tz` cookie (so the common path can't be spoofed into an arbitrary
 * date); editing a past recall passes its explicit `YYYY-MM-DD`.
 *
 * `clientNow` is Unix seconds computed in the browser (the only place the
 * user's zone is known); it falls back to server time when absent.
 */
export async function saveDailyRecall(
  input: SaveDailyRecallInput,
  clientNow?: number | null,
  targetDay?: string | null
): Promise<{ ok: boolean; error?: string; day?: string }> {
  const user = await requireUser();
  const nowSeconds =
    typeof clientNow === "number" && Number.isFinite(clientNow) && clientNow > 0
      ? Math.floor(clientNow)
      : Math.floor(Date.now() / 1000);
  const timeZone = parseTimeZoneCookie(
    (await cookies()).get(TZ_COOKIE)?.value
  );
  const day = resolveDay(targetDay, nowSeconds, timeZone);

  const grade = input.discipline_grade;
  const patch: DailyRecallPatch = {
    wins: cleanList(input.wins),
    mistakes: cleanList(input.mistakes),
    tomorrow: cleanText(input.tomorrow),
    lesson: cleanText(input.lesson),
    journal: cleanText(input.journal),
    emotion: cleanText(input.emotion),
    discipline_grade:
      typeof grade === "number" &&
      Number.isInteger(grade) &&
      grade >= 1 &&
      grade <= 5
        ? grade
        : null,
  };

  await upsertDailyRecall(user.id, day, patch);
  revalidateRecalls();
  return { ok: true, day };
}

/**
 * Deletes a recall for an explicit `YYYY-MM-DD` day. Scoped by user; used by
 * the history cards' delete action. Removing today's recall re-arms the home
 * nudge, since `showRecallNudge` keys off the row's existence.
 */
export async function deleteDailyRecall(
  day: string
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  if (typeof day !== "string" || !DAY_KEY.test(day)) {
    return { ok: false, error: "Unknown day" };
  }
  await deleteDailyRecallRow(user.id, day);
  revalidateRecalls();
  return { ok: true };
}

/** Everything the recall sheet needs to render its form for today. */
export interface RecallEditorData {
  day: string;
  recall: DailyRecall | null;
  stats: {
    total_pnl: number;
    total_trades: number;
    winning_trades: number;
    losing_trades: number;
    break_even_trades: number;
  };
}

/**
 * Loads a recall (if any) plus that day's realized stats, resolved from the
 * same local-day logic as {@link saveDailyRecall}. Defaults to today; pass a
 * `YYYY-MM-DD` day to reopen a past recall for editing. Called lazily when the
 * recall sheet opens, so the sheet can be triggered from any route without the
 * page having to pass data in.
 */
export async function fetchRecallEditorData(
  targetDay?: string | null
): Promise<RecallEditorData> {
  const user = await requireUser();
  const timeZone = parseTimeZoneCookie(
    (await cookies()).get(TZ_COOKIE)?.value
  );
  const day = resolveDay(
    targetDay,
    Math.floor(Date.now() / 1000),
    timeZone
  );
  const [recall, stats] = await Promise.all([
    getDailyRecall(user.id, day),
    getDayStats(user.id, day, timeZone),
  ]);

  return {
    day,
    recall: recall ?? null,
    stats: {
      total_pnl: stats.total_pnl,
      total_trades: stats.total_trades,
      winning_trades: stats.winning_trades,
      losing_trades: stats.losing_trades,
      break_even_trades: stats.break_even_trades,
    },
  };
}
