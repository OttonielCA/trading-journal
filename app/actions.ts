"use server";

import { revalidatePath } from "next/cache";
import {
  createTrade,
  getTradeById,
  updateTrade,
  deleteTrade,
  getRecentSymbols,
  type Trade,
} from "@/lib/db";
import { requireUser } from "@/lib/supabase/server";
import {
  computeMetrics,
  deriveSession,
  autoChartUrl,
  normalizeSymbol,
} from "@/lib/calc";

type BuiltTrade = Omit<Trade, "entry_time" | "exit_time" | "created_at" | "id">;

function optionalNumber(formData: FormData, name: string): number | null {
  const raw = formData.get(name);
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const value = parseFloat(raw);
  return Number.isFinite(value) ? value : null;
}

/**
 * Trade timestamps cross the wire as Unix seconds computed in the browser
 * (the only place the user's timezone is known). The server never parses a
 * timezone-less datetime string, which would resolve against its own zone.
 */
function optionalUnix(formData: FormData, name: string): number | null {
  const raw = formData.get(name);
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : null;
}

function buildTrade(
  formData: FormData,
  entryTime: number
): BuiltTrade | { error: string } {
  const symbol = formData.get("symbol");
  const direction = formData.get("direction");
  const entryPrice = optionalNumber(formData, "entry_price");

  if (typeof symbol !== "string" || !symbol.trim()) {
    return { error: "Symbol is required" };
  }
  if (direction !== "long" && direction !== "short") {
    return { error: "Direction must be long or short" };
  }
  if (entryPrice == null || entryPrice <= 0) {
    return { error: "Entry price is required" };
  }

  const exitPrice = optionalNumber(formData, "exit_price");
  const riskPercent = optionalNumber(formData, "risk_percent");
  const normalized = normalizeSymbol(symbol);

  const metrics = computeMetrics({
    symbol: normalized,
    direction,
    entry_price: entryPrice,
    exit_price: exitPrice,
    lot_size: optionalNumber(formData, "lot_size"),
    stop_loss_price: optionalNumber(formData, "stop_loss_price"),
    take_profit_price: optionalNumber(formData, "take_profit_price"),
    risk_percent: riskPercent,
  });

  const session = (formData.get("session") as string) || null;

  return {
    symbol: normalized,
    direction,
    entry_price: entryPrice,
    exit_price: exitPrice,
    position_size: optionalNumber(formData, "position_size"),
    lot_size: optionalNumber(formData, "lot_size"),
    stop_loss_price: optionalNumber(formData, "stop_loss_price"),
    take_profit_price: optionalNumber(formData, "take_profit_price"),
    risk_percent: riskPercent,
    risk_amount: metrics.risk_amount,
    risk_reward_ratio: metrics.risk_reward_ratio,
    timeframe: (formData.get("timeframe") as string) || null,
    session: session ?? deriveSession(entryTime),
    setup_type: (formData.get("setup_type") as string) || null,
    emotional_state: (formData.get("emotional_state") as string) || null,
    followed_plan: formData.get("followed_plan") === "on" ? 1 : 0,
    chart_url: (formData.get("chart_url") as string) || autoChartUrl(normalized),
    notes: (formData.get("notes") as string) || null,
    tags: (formData.get("tags") as string) || null,
    pnl: metrics.pnl,
    pips: metrics.pips,
    r_multiple: metrics.r_multiple,
  };
}

export async function addTrade(formData: FormData) {
  const user = await requireUser();
  const now = Math.floor(Date.now() / 1000);
  const entryTime = optionalUnix(formData, "entry_time") ?? now;
  const trade = buildTrade(formData, entryTime);
  if ("error" in trade) return;

  await createTrade(user.id, {
    ...trade,
    entry_time: entryTime,
    exit_time:
      trade.exit_price != null
        ? optionalUnix(formData, "exit_time") ?? now
        : null,
  });
  revalidatePath("/");
  revalidatePath("/trades");
  revalidatePath("/analytics");
}

export async function editTrade(id: number, formData: FormData) {
  const user = await requireUser();
  const now = Math.floor(Date.now() / 1000);
  const entryTime = optionalUnix(formData, "entry_time") ?? now;
  const trade = buildTrade(formData, entryTime);
  if ("error" in trade) return;

  let exitTime: number | null = null;
  if (trade.exit_price != null) {
    if (formData.has("exit_time")) {
      // The edit form always sends this field: an empty value means the user
      // turned the exit-time toggle off, so clear it.
      exitTime = optionalUnix(formData, "exit_time");
    } else {
      // Other callers may omit it entirely; keep whatever the trade had.
      const existing = await getTradeById(user.id, id);
      exitTime = existing?.exit_time ?? now;
    }
  }

  await updateTrade(user.id, id, {
    ...trade,
    entry_time: entryTime,
    exit_time: exitTime,
  });

  revalidatePath("/");
  revalidatePath("/trades");
  revalidatePath("/analytics");
  revalidatePath(`/trades/${id}`);
}

/**
 * One-click close at market: fills exit price + time, computes P&L / pips /
 * R-multiple. Called from the Open Positions panel; exit price is pre-filled
 * from the live price API but user-confirmed.
 */
export async function closeTrade(id: number, exitPrice: number) {
  const user = await requireUser();
  const trade = await getTradeById(user.id, id);
  if (!trade || trade.exit_price != null) return;
  if (!Number.isFinite(exitPrice) || exitPrice <= 0) return;

  const metrics = computeMetrics({
    symbol: trade.symbol,
    direction: trade.direction,
    entry_price: trade.entry_price,
    exit_price: exitPrice,
    lot_size: trade.lot_size,
    stop_loss_price: trade.stop_loss_price,
    risk_percent: trade.risk_percent,
  });

  await updateTrade(user.id, id, {
    exit_price: exitPrice,
    exit_time: Math.floor(Date.now() / 1000),
    pnl: metrics.pnl,
    pips: metrics.pips,
    r_multiple: metrics.r_multiple,
  });

  revalidatePath("/");
  revalidatePath("/trades");
  revalidatePath("/analytics");
  revalidatePath(`/trades/${id}`);
}

export async function removeTrade(id: number) {
  const user = await requireUser();
  await deleteTrade(user.id, id);
  revalidatePath("/");
  revalidatePath("/trades");
  revalidatePath("/analytics");
}

/** Recent symbols for the mobile quick-log drawer's autocomplete. */
export async function fetchRecentSymbols() {
  const user = await requireUser();
  return getRecentSymbols(user.id, 5);
}
