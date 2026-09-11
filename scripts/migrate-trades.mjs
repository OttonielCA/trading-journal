/**
 * One-time migration: copies every row from the local SQLite trades.db into
 * Supabase (Postgres). Requires POSTGRES_URL in .env.local.
 *
 * Rows must belong to a user now. Set OWNER_USER_ID to that account's UUID,
 * or leave it unset to assign the rows to the oldest auth user automatically.
 *
 * Run with:  npm run migrate:supabase
 */
import path from "node:path";
import Database from "better-sqlite3";
import postgres from "postgres";

const COLUMNS = [
  "id",
  "symbol",
  "direction",
  "entry_price",
  "exit_price",
  "position_size",
  "lot_size",
  "stop_loss_price",
  "take_profit_price",
  "risk_percent",
  "risk_amount",
  "entry_time",
  "exit_time",
  "notes",
  "tags",
  "pnl",
  "timeframe",
  "session",
  "setup_type",
  "emotional_state",
  "followed_plan",
  "risk_reward_ratio",
  "r_multiple",
  "pips",
  "chart_url",
  "created_at",
];

const POSTGRES_URL = process.env.POSTGRES_URL;
if (!POSTGRES_URL) {
  console.error(
    "POSTGRES_URL is not set. Copy .env.example to .env.local and fill it in, then re-run."
  );
  process.exit(1);
}

const sqlite = new Database(path.join(process.cwd(), "trades.db"), {
  readonly: true,
});
const rows = sqlite
  .prepare(`SELECT ${COLUMNS.join(", ")} FROM trades ORDER BY id`)
  .all();
sqlite.close();

console.log(`Found ${rows.length} trades in local trades.db`);
if (rows.length === 0) {
  console.log("Nothing to migrate.");
  process.exit(0);
}

const sql = postgres(POSTGRES_URL, {
  prepare: false,
  ssl: /sslmode=disable/i.test(POSTGRES_URL) ? false : "require",
});

try {
  let ownerUserId = process.env.OWNER_USER_ID;
  if (!ownerUserId) {
    const [oldest] = await sql`
      SELECT id FROM auth.users ORDER BY created_at ASC LIMIT 1
    `;
    ownerUserId = oldest?.id;
  }
  if (!ownerUserId) {
    throw new Error(
      "No owner found. Set OWNER_USER_ID (the account UUID) and re-run."
    );
  }
  console.log(`Assigning migrated trades to user ${ownerUserId}`);

  const insertColumns = ["user_id", ...COLUMNS];
  const insertRows = rows.map((row) => ({ user_id: ownerUserId, ...row }));

  const result = await sql`
    insert into trades ${sql(insertRows, ...insertColumns)}
    ON CONFLICT (id) DO NOTHING
  `;
  console.log(`Inserted ${result.count} trades into Supabase.`);

  // Re-sync the identity sequence so future inserts get ids above the
  // migrated ones.
  await sql`
    SELECT setval(
      pg_get_serial_sequence('trades', 'id'),
      (SELECT COALESCE(MAX(id), 0) FROM trades) + 1,
      false
    )
  `;
  console.log("Identity sequence synced.");
  console.log("Done. Your journal history now lives in Supabase.");
} finally {
  await sql.end();
}
