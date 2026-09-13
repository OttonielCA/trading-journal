import postgres from "postgres";
import { startOfDayInTimeZone } from "./dates";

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

function db(): postgres.Sql {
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

export interface Trade {
  id?: number;
  user_id?: string;
  symbol: string;
  direction: "long" | "short";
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
  r_multiple?: number | null;
  pips?: number | null;
  chart_url?: string | null;
  created_at?: number;
}

export async function createTrade(userId: string, trade: Trade) {
  const [row] = await db()`
    INSERT INTO trades (
      user_id, symbol, direction, entry_price, exit_price, position_size,
      lot_size, stop_loss_price, take_profit_price, risk_percent, risk_amount,
      entry_time, exit_time, notes, tags, pnl, timeframe, session,
      setup_type, emotional_state, followed_plan, risk_reward_ratio,
      r_multiple, pips, chart_url
    )
    VALUES (
      ${userId}, ${trade.symbol}, ${trade.direction}, ${trade.entry_price},
      ${trade.exit_price ?? null}, ${trade.position_size ?? null},
      ${trade.lot_size ?? null}, ${trade.stop_loss_price ?? null},
      ${trade.take_profit_price ?? null}, ${trade.risk_percent ?? null},
      ${trade.risk_amount ?? null}, ${trade.entry_time},
      ${trade.exit_time ?? null}, ${trade.notes ?? null},
      ${trade.tags ?? null}, ${trade.pnl ?? null}, ${trade.timeframe ?? null},
      ${trade.session ?? null}, ${trade.setup_type ?? null},
      ${trade.emotional_state ?? null}, ${trade.followed_plan ?? 1},
      ${trade.risk_reward_ratio ?? null}, ${trade.r_multiple ?? null},
      ${trade.pips ?? null}, ${trade.chart_url ?? null}
    )
    RETURNING id
  `;

  return row.id as number;
}

export async function getTrades(userId: string, limit = 50) {
  return await db()<Trade[]>`
    SELECT * FROM trades
    WHERE user_id = ${userId}
    ORDER BY entry_time DESC
    LIMIT ${limit}
  `;
}

export async function getTradeById(userId: string, id: number) {
  const rows = await db()<Trade[]>`
    SELECT * FROM trades WHERE id = ${id} AND user_id = ${userId}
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

/** 1-based position of a trade within the user's journal, by entry time. */
export async function getTradePosition(
  userId: string,
  tradeId: number
): Promise<number> {
  const trade = await getTradeById(userId, tradeId);
  if (!trade) return 0;

  const [result] = await db()`
    SELECT COUNT(*)::int AS position
    FROM trades
    WHERE user_id = ${userId} AND entry_time <= ${trade.entry_time}
  `;
  return result.position as number;
}

export async function getOpenTrades(userId: string) {
  return await db()<Trade[]>`
    SELECT * FROM trades
    WHERE user_id = ${userId} AND exit_price IS NULL
    ORDER BY entry_time DESC
  `;
}

/**
 * Closed trades for analytics, oldest first so callers can build an equity
 * curve directly. Capped so a runaway account can't ship the whole table to
 * the browser; revisit with server-side aggregation at scale.
 */
export async function getClosedTrades(userId: string, limit = 5000) {
  return await db()<Trade[]>`
    SELECT * FROM trades
    WHERE user_id = ${userId} AND pnl IS NOT NULL
    ORDER BY COALESCE(exit_time, entry_time) ASC
    LIMIT ${limit}
  `;
}

export async function getStatsSince(userId: string, cutoff: number) {
  const [stats] = await db()`
    SELECT
      COUNT(*)::int AS total_trades,
      COALESCE(SUM(CASE WHEN r_multiple >= 0.5 OR (r_multiple IS NULL AND pnl > 0) THEN 1 ELSE 0 END), 0)::int AS winning_trades,
      COALESCE(SUM(CASE WHEN r_multiple >= 0.5 OR (r_multiple IS NULL AND pnl > 0) THEN pnl ELSE 0 END), 0)::float8 AS total_wins,
      COALESCE(SUM(CASE WHEN pnl < 0 THEN pnl ELSE 0 END), 0)::float8 AS total_losses,
      COALESCE(SUM(CASE WHEN pnl < 0 AND r_multiple >= 0 AND r_multiple < 0.5 OR (r_multiple IS NULL AND pnl = 0) THEN 1 ELSE 0 END), 0)::int AS break_even_trades,
      COALESCE(SUM(CASE WHEN pnl < 0 THEN 1 ELSE 0 END), 0)::int AS losing_trades,
      COALESCE(SUM(pnl), 0)::float8 AS total_pnl
    FROM trades
    WHERE user_id = ${userId} AND entry_time >= ${cutoff} AND pnl IS NOT NULL
  `;

  return stats as unknown as {
    total_trades: number;
    winning_trades: number;
    total_wins: number;
    total_losses: number;
    break_even_trades: number;
    losing_trades: number;
    total_pnl: number;
  };
}

export async function getStats(userId: string, days = 30) {
  const cutoff = Math.floor(Date.now() / 1000) - days * 24 * 60 * 60;
  return getStatsSince(userId, cutoff);
}

/** Closed-trade stats for the current calendar day in the viewer's timezone. */
export async function getTodayStats(userId: string, timeZone?: string) {
  return getStatsSince(userId, startOfDayInTimeZone(timeZone));
}
