import postgres from "postgres";
import { startOfDayInTimeZone } from "./dates";
import type { FrequencyLists } from "./options";

/**
 * Postgres (Supabase) connection, lazy-initialized so the app can still
 * build without env vars. Uses the Supabase transaction pooler, so prepared
 * statements are disabled. Unix timestamps are stored as double precision
 * (unix seconds) to match the JS-number contract the rest of the app uses.
 *
 * Every read/write is scoped by `user_id`: the connection runs as the postgres
 * role and bypasses RLS, so this scoping IS the authorization boundary.
 */
let _sql: postgres.Sql | null = null;

export function db(): postgres.Sql {
  if (!_sql) {
    const url = process.env.POSTGRES_URL;
    if (!url) {
      throw new Error(
        "POSTGRES_URL is not set. Copy .env.example to .env.local and fill in your Supabase connection string."
      );
    }
    _sql = postgres(url, {
      prepare: false,
      ssl: /sslmode=disable/i.test(url) ? false : "require",
    });
  }
  return _sql;
}

/**
 * Entry lifecycle for a trade. `closed` is deliberately absent: it is derived
 * from exit_price / pnl so a trade never needs a status write at exit time.
 */
export type TradeStatus = "planned" | "entered" | "not_entered";

export interface Trade {
  id?: number;
  user_id?: string;
  symbol: string;
  direction: "long" | "short";
  /** planned = waiting for entry, not_entered = archived no-fill setup. */
  status?: TradeStatus;
  entry_price: number;
  exit_price?: number | null;
  position_size?: number | null;
  lot_size?: number | null;
  stop_loss_price?: number | null;
  take_profit_price?: number | null;
  risk_percent?: number | null;
  risk_amount?: number | null;
  entry_time: number;
  exit_time?: number | null;
  notes?: string | null;
  tags?: string | null;
  pnl?: number | null;
  timeframe?: string | null;
  session?: string | null;
  setup_type?: string | null;
  emotional_state?: string | null;
  followed_plan?: number | null;
  risk_reward_ratio?: number | null;
  /** Optional user-recorded target risk:reward (informational only). */
  target_rr?: number | null;
  r_multiple?: number | null;
  pips?: number | null;
  chart_url?: string | null;
  /** Display-only live state written by management actions; null = unchanged. */
  current_stop_price?: number | null;
  current_take_profit_price?: number | null;
  current_lot_size?: number | null;
  last_managed_at?: number | null;
  /** Derived: a stop-to-breakeven event already exists (not a stored column). */
  breakeven_moved?: boolean;
  created_at?: number;
}

export type TradeEventKind =
  | "planned"
  | "opened"
  | "note"
  | "sl_moved"
  | "tp_moved"
  | "partial"
  | "size_changed"
  | "emotion"
  | "thesis"
  | "closed"
  | "not_entered";

/** One row in a trade's append-only management log. */
export interface TradeEvent {
  id?: number;
  trade_id: number;
  user_id?: string;
  kind: TradeEventKind;
  body?: string | null;
  price?: number | null;
  from_price?: number | null;
  size?: number | null;
  created_at?: number;
}

export async function createTrade(userId: string, trade: Trade) {
  const [row] = await db()`
    INSERT INTO trades (
      user_id, symbol, direction, status, entry_price, exit_price, position_size,
      lot_size, stop_loss_price, take_profit_price, risk_percent, risk_amount,
      entry_time, exit_time, notes, tags, pnl, timeframe, session,
      setup_type, emotional_state, followed_plan, risk_reward_ratio,
      r_multiple, pips, chart_url, target_rr
    )
    VALUES (
      ${userId}, ${trade.symbol}, ${trade.direction}, ${trade.status ?? "entered"},
      ${trade.entry_price},
      ${trade.exit_price ?? null}, ${trade.position_size ?? null},
      ${trade.lot_size ?? null}, ${trade.stop_loss_price ?? null},
      ${trade.take_profit_price ?? null}, ${trade.risk_percent ?? null},
      ${trade.risk_amount ?? null}, ${trade.entry_time},
      ${trade.exit_time ?? null}, ${trade.notes ?? null},
      ${trade.tags ?? null}, ${trade.pnl ?? null}, ${trade.timeframe ?? null},
      ${trade.session ?? null}, ${trade.setup_type ?? null},
      ${trade.emotional_state ?? null}, ${trade.followed_plan ?? 1},
      ${trade.risk_reward_ratio ?? null}, ${trade.r_multiple ?? null},
      ${trade.pips ?? null}, ${trade.chart_url ?? null},
      ${trade.target_rr ?? null}
    )
    RETURNING id
  `;

  return row.id as number;
}

/**
 * A page of the user's trades, newest first. `(entry_time, id)` makes the
 * ordering total so offset paging can't skip or repeat rows at a tie.
 */
export async function getTrades(userId: string, limit = 50, offset = 0) {
  return await db()<Trade[]>`
    SELECT * FROM trades
    WHERE user_id = ${userId}
    ORDER BY entry_time DESC, id DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
}

export async function getTradeCount(userId: string): Promise<number> {
  const [row] = await db()`
    SELECT COUNT(*)::int AS count FROM trades WHERE user_id = ${userId}
  `;
  return (row?.count as number | undefined) ?? 0;
}

export async function getTradeById(userId: string, id: number) {
  const rows = await db()<Trade[]>`
    SELECT t.*,
      EXISTS (
        SELECT 1 FROM trade_events e
        WHERE e.trade_id = t.id AND e.user_id = t.user_id
          AND e.kind = 'sl_moved' AND e.price = t.entry_price
      ) AS breakeven_moved
    FROM trades t
    WHERE t.id = ${id} AND t.user_id = ${userId}
  `;
  return rows[0] ?? undefined;
}

export async function updateTrade(
  userId: string,
  id: number,
  trade: Partial<Trade>
) {
  const updates: Record<string, string | number | null> = {};
  for (const [key, value] of Object.entries(trade)) {
    if (
      key === "id" ||
      key === "created_at" ||
      key === "user_id" ||
      value === undefined
    )
      continue;
    updates[key] = value as string | number | null;
  }
  if (Object.keys(updates).length === 0) return;

  await db()`update trades set ${db()(updates)} where id = ${id} and user_id = ${userId}`;
}

export async function deleteTrade(userId: string, id: number) {
  await db()`DELETE FROM trades WHERE id = ${id} AND user_id = ${userId}`;
}

export async function getRecentSymbols(userId: string, limit = 10) {
  const rows = await db()<{ symbol: string }[]>`
    SELECT symbol
    FROM trades
    WHERE user_id = ${userId}
    GROUP BY symbol
    ORDER BY MAX(entry_time) DESC
    LIMIT ${limit}
  `;
  return rows.map((row) => row.symbol);
}

/**
 * The values a user logs most often, for ranking form option lists. One
 * round-trip: four correlated subqueries each aggregate their own column by
 * count. Returns empty arrays for a new account.
 */
export async function getFrequencyLists(
  userId: string,
  limit = 8
): Promise<FrequencyLists> {
  const [row] = await db()<
    {
      symbols: string[] | null;
      setups: string[] | null;
      timeframes: string[] | null;
      sessions: string[] | null;
    }[]
  >`
    SELECT
      COALESCE((SELECT array_agg(v ORDER BY c DESC) FROM (
        SELECT symbol AS v, COUNT(*) AS c FROM trades
        WHERE user_id = ${userId} AND symbol <> ''
        GROUP BY symbol ORDER BY c DESC LIMIT ${limit}
      ) t), '{}'::text[]) AS symbols,
      COALESCE((SELECT array_agg(v ORDER BY c DESC) FROM (
        SELECT setup_type AS v, COUNT(*) AS c FROM trades
        WHERE user_id = ${userId} AND setup_type IS NOT NULL AND setup_type <> ''
        GROUP BY setup_type ORDER BY c DESC LIMIT ${limit}
      ) t), '{}'::text[]) AS setups,
      COALESCE((SELECT array_agg(v ORDER BY c DESC) FROM (
        SELECT timeframe AS v, COUNT(*) AS c FROM trades
        WHERE user_id = ${userId} AND timeframe IS NOT NULL AND timeframe <> ''
        GROUP BY timeframe ORDER BY c DESC LIMIT ${limit}
      ) t), '{}'::text[]) AS timeframes,
      COALESCE((SELECT array_agg(v ORDER BY c DESC) FROM (
        SELECT session AS v, COUNT(*) AS c FROM trades
        WHERE user_id = ${userId} AND session IS NOT NULL AND session <> ''
        GROUP BY session ORDER BY c DESC LIMIT ${limit}
      ) t), '{}'::text[]) AS sessions
  `;

  return {
    symbols: row?.symbols ?? [],
    setups: row?.setups ?? [],
    timeframes: row?.timeframes ?? [],
    sessions: row?.sessions ?? [],
  };
}

/** 1-based position of a trade within the user's journal, by entry time. */
export async function getTradePosition(
  userId: string,
  tradeId: number
): Promise<number> {
  // Single round-trip: the correlated count runs only for the row that
  // matches, and no row comes back if the trade isn't the user's.
  const [result] = await db()`
    SELECT (
      SELECT COUNT(*)::int
      FROM trades
      WHERE user_id = ${userId} AND entry_time <= t.entry_time
    ) AS position
    FROM trades t
    WHERE t.id = ${tradeId} AND t.user_id = ${userId}
  `;
  return (result?.position as number | undefined) ?? 0;
}

export async function getOpenTrades(userId: string) {
  return await db()<Trade[]>`
    SELECT t.*,
      EXISTS (
        SELECT 1 FROM trade_events e
        WHERE e.trade_id = t.id AND e.user_id = t.user_id
          AND e.kind = 'sl_moved' AND e.price = t.entry_price
      ) AS breakeven_moved
    FROM trades t
    WHERE t.user_id = ${userId}
      AND t.exit_price IS NULL
      AND t.status = 'entered'
    ORDER BY t.entry_time DESC
  `;
}

/** Setups logged ahead of entry, waiting for their limit order to trigger. */
export async function getPlannedTrades(userId: string) {
  return await db()<Trade[]>`
    SELECT * FROM trades
    WHERE user_id = ${userId} AND status = 'planned'
    ORDER BY entry_time DESC
  `;
}

export async function createTradeEvent(
  userId: string,
  event: TradeEvent
): Promise<number> {
  const [row] = await db()`
    INSERT INTO trade_events (trade_id, user_id, kind, body, price, from_price, size, created_at)
    VALUES (
      ${event.trade_id}, ${userId}, ${event.kind}, ${event.body ?? null},
      ${event.price ?? null}, ${event.from_price ?? null}, ${event.size ?? null},
      COALESCE(${event.created_at ?? null}, EXTRACT(EPOCH FROM now()))
    )
    RETURNING id
  `;
  return row.id as number;
}

/**
 * Appends several events in one statement (one round-trip, insertion order
 * preserved by ascending id). `created_at` defaults to server "now" per row.
 */
export async function createTradeEvents(
  userId: string,
  events: TradeEvent[]
): Promise<number[]> {
  if (events.length === 0) return [];
  const now = Math.floor(Date.now() / 1000);
  const rows = events.map((event) => ({
    trade_id: event.trade_id,
    user_id: userId,
    kind: event.kind,
    body: event.body ?? null,
    price: event.price ?? null,
    from_price: event.from_price ?? null,
    size: event.size ?? null,
    created_at: event.created_at ?? now,
  }));

  const inserted = await db()`
    INSERT INTO trade_events ${db()(
      rows,
      "trade_id",
      "user_id",
      "kind",
      "body",
      "price",
      "from_price",
      "size",
      "created_at"
    )}
    RETURNING id
  `;
  return inserted.map((row) => row.id as number);
}

/** A trade's full event log, oldest first. */
export async function getTradeEvents(userId: string, tradeId: number) {
  return await db()<TradeEvent[]>`
    SELECT * FROM trade_events
    WHERE user_id = ${userId} AND trade_id = ${tradeId}
    ORDER BY created_at ASC, id ASC
  `;
}

/** Event counts keyed by trade id, for open-position badges. */
export async function getEventCounts(
  userId: string,
  tradeIds: number[]
): Promise<Record<number, number>> {
  if (tradeIds.length === 0) return {};
  const rows = await db()<{ trade_id: number; count: number }[]>`
    SELECT trade_id, COUNT(*)::int AS count
    FROM trade_events
    WHERE user_id = ${userId} AND trade_id IN ${db()(tradeIds)}
    GROUP BY trade_id
  `;
  const counts: Record<number, number> = {};
  for (const row of rows) counts[row.trade_id] = row.count;
  return counts;
}

/** A single event, scoped to the user, used before editing it. */
export async function getTradeEventById(userId: string, id: number) {
  const rows = await db()<TradeEvent[]>`
    SELECT * FROM trade_events
    WHERE id = ${id} AND user_id = ${userId}
  `;
  return rows[0] ?? undefined;
}

/** Overwrites the mutable content fields of an existing event. */
export async function updateTradeEvent(
  userId: string,
  id: number,
  event: Partial<
    Pick<TradeEvent, "body" | "price" | "from_price" | "size" | "created_at">
  >
) {
  await db()`
    UPDATE trade_events
    SET
      body = ${event.body ?? null},
      price = ${event.price ?? null},
      from_price = ${event.from_price ?? null},
      size = ${event.size ?? null},
      created_at = COALESCE(${event.created_at ?? null}, created_at)
    WHERE id = ${id} AND user_id = ${userId}
  `;
}

/** Deletes an event and returns the trade it belonged to (for mirror resync). */
export async function deleteTradeEvent(
  userId: string,
  id: number
): Promise<number | undefined> {
  const [row] = await db()`
    DELETE FROM trade_events
    WHERE id = ${id} AND user_id = ${userId}
    RETURNING trade_id
  `;
  return row?.trade_id as number | undefined;
}

/** Deletes several events and returns the distinct trades they belonged to. */
export async function deleteTradeEvents(
  userId: string,
  ids: number[]
): Promise<number[]> {
  if (ids.length === 0) return [];
  const rows = await db()`
    DELETE FROM trade_events
    WHERE user_id = ${userId} AND id IN ${db()(ids)}
    RETURNING trade_id
  `;
  return Array.from(new Set(rows.map((row) => row.trade_id as number)));
}

export interface ManagementFlags {
  trade_id: number;
  partial: boolean;
  trailed: boolean;
  moved_be: boolean;
  event_count: number;
}

/**
 * Per (closed) trade management flags for the analytics breakdown: whether any
 * event was a partial, a stop move away from entry (trailed), or a stop move
 * to entry (breakeven).
 */
export async function getManagementTrades(
  userId: string
): Promise<ManagementFlags[]> {
  return await db()<ManagementFlags[]>`
    SELECT
      t.id AS trade_id,
      COALESCE(bool_or(e.kind = 'partial'), false) AS partial,
      COALESCE(bool_or(e.kind = 'sl_moved' AND e.price <> t.entry_price), false) AS trailed,
      COALESCE(bool_or(e.kind = 'sl_moved' AND e.price = t.entry_price), false) AS moved_be,
      COUNT(e.id)::int AS event_count
    FROM trades t
    LEFT JOIN trade_events e ON e.trade_id = t.id AND e.user_id = t.user_id
    WHERE t.user_id = ${userId} AND t.pnl IS NOT NULL
    GROUP BY t.id
  `;
}

/**
 * The subset of columns the analytics dashboard actually reads. `SELECT *` was
 * dragging `notes`, `tags`, `chart_url`, and friends into the RSC payload even
 * though nothing on that page renders them — `notes` alone can balloon the
 * payload. Structurally assignable to `Trade` (the omitted fields are
 * optional), so callers keep the richer type.
 */
export type AnalyticsTrade = Pick<
  Trade,
  | "id"
  | "symbol"
  | "direction"
  | "entry_price"
  | "exit_price"
  | "lot_size"
  | "entry_time"
  | "exit_time"
  | "pnl"
  | "pips"
  | "r_multiple"
  | "risk_percent"
  | "risk_reward_ratio"
  | "stop_loss_price"
  | "take_profit_price"
  | "timeframe"
  | "session"
  | "setup_type"
  | "emotional_state"
  | "followed_plan"
>;

/** Closed trades for analytics, projected to the columns the dashboard reads. */
export async function getAnalyticsTrades(
  userId: string,
  limit = 5000
): Promise<AnalyticsTrade[]> {
  return (await db()<AnalyticsTrade[]>`
    SELECT
      id, symbol, direction, entry_price, exit_price, lot_size,
      entry_time, exit_time, pnl, pips, r_multiple, risk_percent,
      risk_reward_ratio, stop_loss_price, take_profit_price,
      timeframe, session, setup_type, emotional_state, followed_plan
    FROM trades
    WHERE user_id = ${userId} AND pnl IS NOT NULL
    ORDER BY COALESCE(exit_time, entry_time) ASC
    LIMIT ${limit}
  `);
}

/**
 * Everything the setup-pipeline panel needs from un-entered setups: planned
 * (still waiting) and not_entered (archived no-fill). Executed setups already
 * arrive via {@link getAnalyticsTrades}.
 */
export type PipelineTrade = Pick<
  Trade,
  | "id"
  | "symbol"
  | "direction"
  | "status"
  | "entry_price"
  | "entry_time"
  | "pnl"
  | "r_multiple"
  | "setup_type"
  | "session"
  | "timeframe"
  | "emotional_state"
  | "followed_plan"
>;

export async function getPipelineTrades(
  userId: string
): Promise<PipelineTrade[]> {
  return await db()<PipelineTrade[]>`
    SELECT
      id, symbol, direction, status, entry_price, entry_time,
      pnl, r_multiple, setup_type, session, timeframe, emotional_state,
      followed_plan
    FROM trades
    WHERE user_id = ${userId} AND status IN ('planned', 'not_entered')
    ORDER BY entry_time DESC
  `;
}

export async function getStatsSince(userId: string, cutoff: number) {
  // Outcome counts (win/loss/break-even) mirror getTradeOutcome exactly so
  // they match the analytics dashboard: R >= 0.5 wins, 0 <= R < 0.5 is
  // break-even, R < 0 loses, with a P&L-sign fallback when R is absent. Each
  // closed row lands in exactly one bucket, so W + L + BE == total_trades.
  // Money aggregates stay P&L-sign based (as in computeKpis).
  const [stats] = await db()`
    SELECT
      COUNT(*)::int AS total_trades,
      COALESCE(SUM(CASE WHEN (r_multiple >= 0.5) OR (r_multiple IS NULL AND pnl > 0) THEN 1 ELSE 0 END), 0)::int AS winning_trades,
      COALESCE(SUM(CASE WHEN (r_multiple < 0) OR (r_multiple IS NULL AND pnl < 0) THEN 1 ELSE 0 END), 0)::int AS losing_trades,
      COALESCE(SUM(CASE WHEN (r_multiple >= 0 AND r_multiple < 0.5) OR (r_multiple IS NULL AND pnl = 0) THEN 1 ELSE 0 END), 0)::int AS break_even_trades,
      COALESCE(SUM(CASE WHEN pnl > 0 THEN pnl ELSE 0 END), 0)::float8 AS total_wins,
      COALESCE(SUM(CASE WHEN pnl < 0 THEN pnl ELSE 0 END), 0)::float8 AS total_losses,
      COALESCE(AVG(CASE WHEN pnl > 0 THEN pnl END), 0)::float8 AS avg_win,
      COALESCE(AVG(CASE WHEN pnl < 0 THEN pnl END), 0)::float8 AS avg_loss,
      COALESCE(SUM(pnl), 0)::float8 AS total_pnl
    FROM trades
    WHERE user_id = ${userId} AND entry_time >= ${cutoff} AND pnl IS NOT NULL
  `;

  return stats as unknown as {
    total_trades: number;
    winning_trades: number;
    losing_trades: number;
    break_even_trades: number;
    total_wins: number;
    total_losses: number;
    avg_win: number;
    avg_loss: number;
    total_pnl: number;
  };
}

export async function getStats(userId: string, days = 30) {
  const cutoff = Math.floor(Date.now() / 1000) - days * 24 * 60 * 60;
  return getStatsSince(userId, cutoff);
}

/**
 * Realized P&L of closed trades that settled after `asOf` (unix seconds). Used
 * to turn a saved current balance snapshot into the live account balance: the
 * snapshot plus this value. Mirrors `lib/balance.pnlAfter`.
 */
export async function getPnlAfter(
  userId: string,
  asOf: number
): Promise<number> {
  const [row] = await db()`
    SELECT COALESCE(SUM(pnl), 0)::float8 AS pnl
    FROM trades
    WHERE user_id = ${userId}
      AND pnl IS NOT NULL
      AND COALESCE(exit_time, entry_time) > ${asOf}
  `;
  return (row?.pnl as number | undefined) ?? 0;
}

/** Closed-trade stats for the current calendar day in the viewer's timezone. */
export async function getTodayStats(userId: string, timeZone?: string) {
  return getStatsSince(userId, startOfDayInTimeZone(timeZone));
}

/**
 * Closed-trade stats for one local calendar day (`"YYYY-MM-DD"`), bounded to
 * that day in the viewer's timezone. Used by the recall editor when it opens a
 * past day rather than today.
 */
export async function getDayStats(
  userId: string,
  day: string,
  timeZone?: string
) {
  const noon = new Date(`${day}T12:00:00Z`);
  if (!Number.isFinite(noon.getTime())) return getTodayStats(userId, timeZone);
  const start = startOfDayInTimeZone(timeZone, noon);
  const nextNoon = new Date(noon.getTime() + 24 * 60 * 60 * 1000);
  const end = startOfDayInTimeZone(timeZone, nextNoon);

  // Same buckets as getStatsSince so recall stats match the analytics view.
  const [stats] = await db()`
    SELECT
      COUNT(*)::int AS total_trades,
      COALESCE(SUM(CASE WHEN (r_multiple >= 0.5) OR (r_multiple IS NULL AND pnl > 0) THEN 1 ELSE 0 END), 0)::int AS winning_trades,
      COALESCE(SUM(CASE WHEN (r_multiple < 0) OR (r_multiple IS NULL AND pnl < 0) THEN 1 ELSE 0 END), 0)::int AS losing_trades,
      COALESCE(SUM(CASE WHEN (r_multiple >= 0 AND r_multiple < 0.5) OR (r_multiple IS NULL AND pnl = 0) THEN 1 ELSE 0 END), 0)::int AS break_even_trades,
      COALESCE(SUM(CASE WHEN pnl > 0 THEN pnl ELSE 0 END), 0)::float8 AS total_wins,
      COALESCE(SUM(CASE WHEN pnl < 0 THEN pnl ELSE 0 END), 0)::float8 AS total_losses,
      COALESCE(AVG(CASE WHEN pnl > 0 THEN pnl END), 0)::float8 AS avg_win,
      COALESCE(AVG(CASE WHEN pnl < 0 THEN pnl END), 0)::float8 AS avg_loss,
      COALESCE(SUM(pnl), 0)::float8 AS total_pnl
    FROM trades
    WHERE user_id = ${userId}
      AND entry_time >= ${start} AND entry_time < ${end}
      AND pnl IS NOT NULL
  `;

  return stats as unknown as Awaited<ReturnType<typeof getStatsSince>>;
}

/**
 * One day's end-of-day reflection. `day` is the trader's LOCAL calendar day as
 * `"YYYY-MM-DD"` (see `localDayKey`), and is unique per user: saving a day
 * edits its note in place rather than appending another.
 */
export interface DailyRecall {
  id?: number;
  user_id?: string;
  /** Local calendar day, `"YYYY-MM-DD"`. */
  day: string;
  wins: string[];
  mistakes: string[];
  tomorrow?: string | null;
  lesson?: string | null;
  journal?: string | null;
  emotion?: string | null;
  /** Self-assessed execution quality, 1 (poor) .. 5 (clean). */
  discipline_grade?: number | null;
  created_at?: number;
  updated_at?: number;
}

/** Columns the recall form may write. Omitted keys are left untouched. */
export type DailyRecallPatch = Pick<
  DailyRecall,
  | "wins"
  | "mistakes"
  | "tomorrow"
  | "lesson"
  | "journal"
  | "emotion"
  | "discipline_grade"
>;

/** One day's recall, or undefined when the user hasn't journaled it yet. */
export async function getDailyRecall(userId: string, day: string) {
  const rows = await db()<DailyRecall[]>`
    SELECT
      id, user_id, to_char(day, 'YYYY-MM-DD') AS day,
      wins, mistakes, tomorrow, lesson, journal, emotion,
      discipline_grade, created_at, updated_at
    FROM daily_recalls
    WHERE user_id = ${userId} AND day = ${day}::date
  `;
  return rows[0] ?? undefined;
}

/**
 * A page of the user's recalls, newest day first. `(day, id)` keeps the order
 * total so offset paging can't skip or repeat rows at a tie. `day` is returned
 * as `YYYY-MM-DD` text so the client never has to guess the driver's DATE form.
 */
export async function getDailyRecalls(
  userId: string,
  limit = 30,
  offset = 0
): Promise<DailyRecall[]> {
  return await db()<DailyRecall[]>`
    SELECT
      id, user_id, to_char(day, 'YYYY-MM-DD') AS day,
      wins, mistakes, tomorrow, lesson, journal, emotion,
      discipline_grade, created_at, updated_at
    FROM daily_recalls
    WHERE user_id = ${userId}
    ORDER BY day DESC, id DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
}

/**
 * Creates the day's recall or overwrites the existing one. The UNIQUE
 * (user_id, day) constraint is what guarantees "one note per day"; array
 * fields are replaced wholesale so clearing every win removes the row entry.
 */
export async function upsertDailyRecall(
  userId: string,
  day: string,
  patch: DailyRecallPatch
): Promise<void> {
  const row = {
    user_id: userId,
    day,
    wins: patch.wins,
    mistakes: patch.mistakes,
    tomorrow: patch.tomorrow ?? null,
    lesson: patch.lesson ?? null,
    journal: patch.journal ?? null,
    emotion: patch.emotion ?? null,
    discipline_grade: patch.discipline_grade ?? null,
  };

  await db()`
    INSERT INTO daily_recalls ${db()(row)}
    ON CONFLICT (user_id, day) DO UPDATE SET
      wins = EXCLUDED.wins,
      mistakes = EXCLUDED.mistakes,
      tomorrow = EXCLUDED.tomorrow,
      lesson = EXCLUDED.lesson,
      journal = EXCLUDED.journal,
      emotion = EXCLUDED.emotion,
      discipline_grade = EXCLUDED.discipline_grade,
      updated_at = EXTRACT(EPOCH FROM now())
  `;
}

/** Deletes one day's recall. Scoped by user, so it only ever removes own rows. */
export async function deleteDailyRecall(userId: string, day: string) {
  await db()`
    DELETE FROM daily_recalls
    WHERE user_id = ${userId} AND day = ${day}::date
  `;
}

/**
 * The day keys the user has journaled since (and including) `sinceDay`, newest
 * first. Used to derive the recall streak and cadence without loading every
 * note's body.
 */
export async function getRecallDays(
  userId: string,
  sinceDay: string
): Promise<string[]> {
  const rows = await db()<{ day: string }[]>`
    SELECT to_char(day, 'YYYY-MM-DD') AS day
    FROM daily_recalls
    WHERE user_id = ${userId} AND day >= ${sinceDay}::date
    ORDER BY day DESC
  `;
  return rows.map((row) => row.day);
}

/**
 * Whether an auth account already exists for this email. Emails are stored
 * case-insensitively by Supabase, so compare on `lower()`. This connection runs
 * as the postgres role, which can read the `auth` schema.
 */
export async function emailExists(email: string): Promise<boolean> {
  const [row] = await db()`
    SELECT 1 AS found
    FROM auth.users
    WHERE lower(email) = lower(${email})
    LIMIT 1
  `;
  return row != null;
}
