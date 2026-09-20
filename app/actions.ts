"use server";

import { revalidatePath } from "next/cache";
import {
  createTrade,
  getTradeById,
  getTrades,
  updateTrade,
  deleteTrade,
  createTradeEvent,
  createTradeEvents,
  getTradeEvents,
  getTradeEventById,
  updateTradeEvent as updateTradeEventRow,
  deleteTradeEvent,
  deleteTradeEvents,
  type Trade,
  type TradeEvent,
  type TradeEventKind,
  type TradeStatus,
} from "@/lib/db";
import { requireUser } from "@/lib/supabase/server";
import { getCurrentProfile, setSymbolAlias } from "@/lib/profile";
import {
  isKnownInstrument,
  normalizeSymbol,
  resolveSymbolAlias,
  UNTRACKED_SYMBOL_MESSAGE,
  instrumentSpec,
} from "@/lib/instruments";
import type { Profile } from "@/lib/profile";
import { eventMeta, EVENT_KINDS } from "@/lib/events";
import { MARKETS } from "@/lib/options";
import {
  computeMetrics,
  deriveSession,
  autoChartUrl,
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

const TRADE_STATUSES: TradeStatus[] = ["planned", "entered", "not_entered"];

/** The submitted lifecycle status, falling back when absent/unknown. */
function readTradeStatus(formData: FormData, fallback: TradeStatus): TradeStatus {
  const raw = formData.get("status");
  return typeof raw === "string" && (TRADE_STATUSES as string[]).includes(raw)
    ? (raw as TradeStatus)
    : fallback;
}

const MARKET_VALUES = new Set(MARKETS.map((m) => m.value));

function resolveSpec(
  symbol: string,
  profile: Pick<Profile, "markets" | "symbol_specs"> | null | undefined,
  market?: string | null
) {
  // An explicit market (from a saved alias or one just supplied) wins; otherwise
  // the trader's first market disambiguates an unknown ticker so it can't be
  // sized as an FX pair. Per-symbol overrides always win inside instrumentSpec.
  const effectiveMarket = market ?? profile?.markets?.[0] ?? null;
  return instrumentSpec(symbol, effectiveMarket, profile?.symbol_specs ?? null);
}

/**
 * Resolves the submitted ticker to a canonical symbol + market. A previously
 * saved alias wins; an exactly-known instrument needs no mapping; anything
 * else must arrive with a `resolved_symbol` + `resolved_market` (from the
 * form's Add Context panel), which is then persisted for next time.
 */
async function resolveSubmittedSymbol(
  userId: string,
  formData: FormData,
  profile: Profile | null
): Promise<{ symbol: string; market: string | null } | { error: string }> {
  const raw = formData.get("symbol");
  if (typeof raw !== "string" || !raw.trim()) {
    return { error: "Symbol is required" };
  }

  const key = normalizeSymbol(raw);
  const aliases = profile?.symbol_aliases ?? {};
  const alias = resolveSymbolAlias(key, aliases);
  if (alias) return { symbol: alias.symbol, market: alias.market };

  if (isKnownInstrument(key, { symbolSpecs: profile?.symbol_specs, aliases })) {
    return { symbol: key, market: profile?.markets?.[0] ?? null };
  }

  const resolvedRaw = formData.get("resolved_symbol");
  const marketRaw = formData.get("resolved_market");
  const canonical =
    typeof resolvedRaw === "string" ? normalizeSymbol(resolvedRaw) : "";
  const market = typeof marketRaw === "string" ? marketRaw.trim() : "";
  if (!canonical || !MARKET_VALUES.has(market)) {
    return { error: UNTRACKED_SYMBOL_MESSAGE };
  }

  await setSymbolAlias(userId, key, { symbol: canonical, market });
  return { symbol: canonical, market };
}

function buildTrade(
  formData: FormData,
  entryTime: number,
  resolved: { symbol: string; market: string | null },
  profile: Pick<Profile, "markets" | "symbol_specs" | "base_currency"> | null =
    null,
  existingStatus: TradeStatus = "entered"
): BuiltTrade | { error: string } {
  const direction = formData.get("direction");
  const entryPrice = optionalNumber(formData, "entry_price");

  if (!resolved.symbol) {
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
  const normalized = resolved.symbol;
  const accountCurrency = profile?.base_currency ?? null;
  // Same spec resolution the form used, so the preview equals what is stored.
  const spec = resolveSpec(normalized, profile, resolved.market);

  // A planned / no-entry setup can never carry an exit; and any exit means the
  // trade was entered, so the two can't disagree.
  let status = readTradeStatus(formData, existingStatus);
  if (exitPrice != null) status = "entered";
  const activeExit = status === "entered" ? exitPrice : null;

  const metrics = computeMetrics({
    symbol: normalized,
    contractSize: spec.contractSize,
    accountCurrency,
    direction,
    entry_price: entryPrice,
    exit_price: activeExit,
    lot_size: optionalNumber(formData, "lot_size"),
    stop_loss_price: optionalNumber(formData, "stop_loss_price"),
    take_profit_price: optionalNumber(formData, "take_profit_price"),
    risk_percent: riskPercent,
  });

  const session = (formData.get("session") as string) || null;

  return {
    symbol: normalized,
    direction,
    status,
    entry_price: entryPrice,
    exit_price: activeExit,
    position_size: optionalNumber(formData, "position_size"),
    lot_size: optionalNumber(formData, "lot_size"),
    stop_loss_price: optionalNumber(formData, "stop_loss_price"),
    take_profit_price: optionalNumber(formData, "take_profit_price"),
    risk_percent: riskPercent,
    risk_amount: metrics.risk_amount,
    risk_reward_ratio: metrics.risk_reward_ratio,
    target_rr: optionalNumber(formData, "target_rr"),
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

export async function addTrade(
  formData: FormData
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  const profile = await getCurrentProfile();
  const now = Math.floor(Date.now() / 1000);
  const entryTime = optionalUnix(formData, "entry_time") ?? now;
  const resolved = await resolveSubmittedSymbol(user.id, formData, profile);
  if ("error" in resolved) return { ok: false, error: resolved.error };

  const trade = buildTrade(
    formData,
    entryTime,
    resolved,
    profile,
    "entered"
  );
  if ("error" in trade) return { ok: false, error: trade.error };

  const id = await createTrade(user.id, {
    ...trade,
    entry_time: entryTime,
    exit_time:
      trade.exit_price != null
        ? optionalUnix(formData, "exit_time") ?? now
        : null,
  });
  await createTradeEvent(user.id, {
    trade_id: id,
    kind:
      trade.status === "planned"
        ? "planned"
        : trade.status === "not_entered"
          ? "not_entered"
          : "opened",
    price: trade.entry_price,
  });
  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/analytics");
  revalidatePath("/settings");
  return { ok: true };
}

export async function editTrade(
  id: number,
  formData: FormData
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  const now = Math.floor(Date.now() / 1000);
  const existing = await getTradeById(user.id, id);
  if (!existing) return { ok: false, error: "Trade not found" };
  const profile = await getCurrentProfile();
  const entryTime = optionalUnix(formData, "entry_time") ?? now;
  const resolved = await resolveSubmittedSymbol(user.id, formData, profile);
  if ("error" in resolved) return { ok: false, error: resolved.error };

  const trade = buildTrade(
    formData,
    entryTime,
    resolved,
    profile,
    existing.status ?? "entered"
  );
  if ("error" in trade) return { ok: false, error: trade.error };

  let exitTime: number | null = null;
  if (trade.exit_price != null) {
    if (formData.has("exit_time")) {
      // The edit form always sends this field: an empty value means the user
      // turned the exit-time toggle off, so clear it.
      exitTime = optionalUnix(formData, "exit_time");
    } else {
      // Other callers may omit it entirely; keep whatever the trade had.
      exitTime = existing.exit_time ?? now;
    }
  }

  await updateTrade(user.id, id, {
    ...trade,
    entry_time: entryTime,
    exit_time: exitTime,
  });

  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/analytics");
  revalidatePath(`/history/${id}`);
  revalidatePath("/settings");
  return { ok: true };
}

/**
 * One-click close at market: fills exit price + time, computes P&L / pips /
 * R-multiple. Called from the Open Positions panel; exit price is pre-filled
 * from the live price API but user-confirmed. `exitTime` (Unix seconds,
 * browser-local) lets the user backdate the close to when it actually
 * happened; it defaults to now and can't precede the entry.
 */
export async function closeTrade(
  id: number,
  exitPrice: number,
  exitTime?: number | null
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  const trade = await getTradeById(user.id, id);
  if (!trade || trade.status !== "entered" || trade.exit_price != null) {
    return { ok: false, error: "Trade can't be closed" };
  }
  if (!Number.isFinite(exitPrice) || exitPrice <= 0) {
    return { ok: false, error: "Enter a valid close price" };
  }

  const closedAt = isPositive(exitTime)
    ? Math.floor(exitTime)
    : Math.floor(Date.now() / 1000);
  if (closedAt < trade.entry_time) {
    return { ok: false, error: "Exit time can't be before entry" };
  }

  const profile = await getCurrentProfile();
  const metrics = computeMetrics({
    symbol: trade.symbol,
    contractSize: resolveSpec(trade.symbol, profile).contractSize,
    accountCurrency: profile?.base_currency ?? null,
    direction: trade.direction,
    entry_price: trade.entry_price,
    exit_price: exitPrice,
    lot_size: trade.lot_size,
    stop_loss_price: trade.stop_loss_price,
    risk_percent: trade.risk_percent,
  });

  await updateTrade(user.id, id, {
    exit_price: exitPrice,
    exit_time: closedAt,
    pnl: metrics.pnl,
    pips: metrics.pips,
    r_multiple: metrics.r_multiple,
  });
  await createTradeEvent(user.id, {
    trade_id: id,
    kind: "closed",
    price: exitPrice,
    created_at: closedAt,
  });

  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/analytics");
  revalidatePath(`/history/${id}`);
  return { ok: true };
}

/**
 * One-tap entry: turn a planned setup into a live position at its planned
 * price, stamping the fill at "now". No prompt — the trade can be edited after
 * if the fill differed.
 */
export async function markTradeEntered(id: number) {
  const user = await requireUser();
  const trade = await getTradeById(user.id, id);
  if (!trade || trade.status !== "planned") return;

  await updateTrade(user.id, id, {
    status: "entered",
    entry_time: Math.floor(Date.now() / 1000),
  });
  await createTradeEvent(user.id, {
    trade_id: id,
    kind: "opened",
    price: trade.entry_price,
  });

  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/analytics");
  revalidatePath(`/history/${id}`);
}

/**
 * Archive a planned setup the market never triggered. It stays in the journal
 * as a "good setup, no entry" record (and feeds setup-pipeline analytics); the
 * edit form can restore it to planned if that was a mistake.
 */
export async function cancelPlannedTrade(id: number) {
  const user = await requireUser();
  const trade = await getTradeById(user.id, id);
  if (!trade || trade.status !== "planned") return;

  await updateTrade(user.id, id, { status: "not_entered" });
  await createTradeEvent(user.id, {
    trade_id: id,
    kind: "not_entered",
    price: trade.entry_price,
  });

  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/analytics");
  revalidatePath(`/history/${id}`);
}

/**
 * A page of the trade history for the client's infinite scroll. `hasMore` is
 * derived from a full page coming back, so the caller just keeps fetching
 * until it's false.
 */
export async function fetchTrades(input: { offset: number; limit: number }) {
  const user = await requireUser();
  const offset =
    Number.isFinite(input.offset) && input.offset > 0
      ? Math.floor(input.offset)
      : 0;
  const limit =
    Number.isFinite(input.limit) && input.limit > 0
      ? Math.min(Math.floor(input.limit), 500)
      : 20;
  const trades = await getTrades(user.id, limit, offset);
  return { trades, hasMore: trades.length === limit };
}

function isPositive(n: number | null | undefined): n is number {
  return typeof n === "number" && Number.isFinite(n) && n > 0;
}

/**
 * Recompute the display-only `current_*` mirrors on a trade from its event log.
 * Entry values (`stop_loss_price`, `take_profit_price`, `lot_size`) are never
 * touched, so R-multiple math keeps using the original risk.
 */
function mirrorsFromEvents(trade: Trade, events: TradeEvent[]): Partial<Trade> {
  let currentStop: number | null = null;
  let currentTp: number | null = null;
  let currentLot: number | null = null;
  let lastManagedAt: number | null = null;

  for (const e of events) {
    if (eventMeta(e.kind).management && e.created_at != null) {
      if (lastManagedAt == null || e.created_at > lastManagedAt) {
        lastManagedAt = e.created_at;
      }
    }
    if (e.kind === "sl_moved" && isPositive(e.price)) currentStop = e.price;
    if (e.kind === "tp_moved" && isPositive(e.price)) currentTp = e.price;
    if (e.kind === "size_changed" && isPositive(e.size)) currentLot = e.size;
    if (e.kind === "partial" && isPositive(e.size)) {
      const base = currentLot ?? (isPositive(trade.lot_size) ? trade.lot_size : null);
      if (base != null) currentLot = Math.max(0, base - e.size);
    }
  }

  return {
    current_stop_price: currentStop,
    current_take_profit_price: currentTp,
    current_lot_size: currentLot,
    last_managed_at: lastManagedAt,
  };
}

async function resyncMirrors(userId: string, trade: Trade) {
  if (trade.id == null) return;
  const events = await getTradeEvents(userId, trade.id);
  await updateTrade(userId, trade.id, mirrorsFromEvents(trade, events));
}

export interface TradeEventDraft {
  kind: TradeEventKind;
  body?: string | null;
  price?: number | null;
  fromPrice?: number | null;
  size?: number | null;
}

export interface AddTradeEventInput extends TradeEventDraft {
  tradeId: number;
  /** Unix seconds; omit to stamp the event at server "now". */
  createdAt?: number | null;
}

export interface AddTradeEventsInput {
  tradeId: number;
  events: TradeEventDraft[];
  /** Unix seconds applied to the whole batch; omit for server "now". */
  createdAt?: number | null;
}

/** Validate one draft against the trade it belongs to. */
function normalizeEvent(
  trade: Trade,
  draft: TradeEventDraft,
  breakevenStaged: boolean
): { ok: true; event: TradeEvent } | { ok: false; error: string } {
  if (!(draft.kind in EVENT_KINDS)) {
    return { ok: false, error: "Unknown event type" };
  }

  const meta = eventMeta(draft.kind);
  const body = draft.body?.trim() || null;
  const price = isPositive(draft.price) ? draft.price : null;
  const size = isPositive(draft.size) ? draft.size : null;

  const needsBody =
    draft.kind === "note" || draft.kind === "emotion" || draft.kind === "thesis";
  if (needsBody && !body) return { ok: false, error: "Add a note first" };
  if (meta.requiresPrice && price == null) {
    return { ok: false, error: "A price is required" };
  }
  if (meta.requiresSize && size == null) {
    return { ok: false, error: "A size is required" };
  }
  if (
    draft.kind === "sl_moved" &&
    price != null &&
    price === trade.entry_price &&
    (trade.breakeven_moved || breakevenStaged)
  ) {
    return { ok: false, error: "Stop is already at breakeven" };
  }

  return {
    ok: true,
    event: {
      trade_id: trade.id!,
      kind: draft.kind,
      body,
      price,
      from_price: draft.fromPrice ?? null,
      size,
    },
  };
}

const REVALIDATE_TRADE_PATHS = ["/", "/history", "/analytics"] as const;

function revalidateTrade(id: number) {
  for (const path of REVALIDATE_TRADE_PATHS) revalidatePath(path);
  revalidatePath(`/history/${id}`);
}

/**
 * Append one or more management events to a trade in a single batch (all or
 * nothing) and refresh its display mirrors. Returns a result so the client can
 * surface validation. Callers decide when logging is appropriate: the trade
 * page locks the composer once a trade is closed, while edit mode keeps it open
 * so past sessions can be corrected.
 */
export async function addTradeEvents(
  input: AddTradeEventsInput
): Promise<{ ok: boolean; error?: string; ids?: number[] }> {
  const user = await requireUser();
  const trade = await getTradeById(user.id, input.tradeId);
  if (!trade) return { ok: false, error: "Trade not found" };
  if (input.events.length === 0) return { ok: false, error: "Nothing to log" };

  const createdAt = isPositive(input.createdAt)
    ? Math.floor(input.createdAt)
    : Math.floor(Date.now() / 1000);

  const events: TradeEvent[] = [];
  let breakevenStaged = false;
  for (const draft of input.events) {
    const normalized = normalizeEvent(trade, draft, breakevenStaged);
    if (!normalized.ok) return normalized;
    events.push({ ...normalized.event, created_at: createdAt });
    if (
      draft.kind === "sl_moved" &&
      isPositive(draft.price) &&
      draft.price === trade.entry_price
    ) {
      breakevenStaged = true;
    }
  }

  const ids = await createTradeEvents(user.id, events);
  await resyncMirrors(user.id, trade);
  revalidateTrade(trade.id!);
  return { ok: true, ids };
}

/** Single-event convenience wrapper around {@link addTradeEvents}. */
export async function addTradeEvent(
  input: AddTradeEventInput
): Promise<{ ok: boolean; error?: string; id?: number }> {
  const res = await addTradeEvents({
    tradeId: input.tradeId,
    events: [
      {
        kind: input.kind,
        body: input.body,
        price: input.price,
        fromPrice: input.fromPrice,
        size: input.size,
      },
    ],
    createdAt: input.createdAt,
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, id: res.ids?.[0] };
}

/** User-authored event kinds the management editor may rewrite. Lifecycle
 * markers (`opened` / `closed`) stay read-only so exit/entry math can't drift. */
const EDITABLE_EVENT_KINDS: TradeEventKind[] = [
  "note",
  "emotion",
  "thesis",
  "sl_moved",
  "tp_moved",
  "partial",
  "size_changed",
];

export interface UpdateTradeEventInput {
  eventId: number;
  body?: string | null;
  price?: number | null;
  fromPrice?: number | null;
  size?: number | null;
  /** Unix seconds; omit to leave the event's recorded time untouched. */
  createdAt?: number | null;
}

/** Rewrite an existing management event and refresh the trade's mirrors. */
export async function updateTradeEvent(
  input: UpdateTradeEventInput
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  const existing = await getTradeEventById(user.id, input.eventId);
  if (!existing) return { ok: false, error: "Event not found" };
  if (!EDITABLE_EVENT_KINDS.includes(existing.kind)) {
    return { ok: false, error: "This entry can't be edited" };
  }

  const trade = await getTradeById(user.id, existing.trade_id);
  if (!trade) return { ok: false, error: "Trade not found" };

  const meta = eventMeta(existing.kind);
  const body = input.body?.trim() || null;
  const price = isPositive(input.price) ? input.price : null;
  const size = isPositive(input.size) ? input.size : null;
  const fromPrice = isPositive(input.fromPrice) ? input.fromPrice : null;

  const needsBody =
    existing.kind === "note" ||
    existing.kind === "emotion" ||
    existing.kind === "thesis";
  if (needsBody && !body) return { ok: false, error: "Add a note first" };
  if (meta.requiresPrice && price == null) {
    return { ok: false, error: "A price is required" };
  }
  if (meta.requiresSize && size == null) {
    return { ok: false, error: "A size is required" };
  }

  await updateTradeEventRow(user.id, input.eventId, {
    body,
    price,
    from_price: fromPrice,
    size,
    created_at: isPositive(input.createdAt)
      ? Math.floor(input.createdAt)
      : undefined,
  });
  await resyncMirrors(user.id, trade);

  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/analytics");
  revalidatePath(`/history/${existing.trade_id}`);
  return { ok: true };
}

/** Delete an event and recompute the trade's mirrors from what remains. */
export async function removeTradeEvent(eventId: number) {
  const user = await requireUser();
  const tradeId = await deleteTradeEvent(user.id, eventId);
  if (tradeId == null) return;

  const trade = await getTradeById(user.id, tradeId);
  if (trade) await resyncMirrors(user.id, trade);

  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/analytics");
  revalidatePath(`/history/${tradeId}`);
}

/** Delete a logged batch and recompute each affected trade's mirrors once. */
export async function removeTradeEvents(eventIds: number[]) {
  const user = await requireUser();
  if (eventIds.length === 0) return;

  const tradeIds = await deleteTradeEvents(user.id, eventIds);
  for (const tradeId of tradeIds) {
    const trade = await getTradeById(user.id, tradeId);
    if (trade) await resyncMirrors(user.id, trade);
    revalidatePath(`/history/${tradeId}`);
  }

  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/analytics");
}

export async function removeTrade(id: number) {
  const user = await requireUser();
  await deleteTrade(user.id, id);
  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/analytics");
}
