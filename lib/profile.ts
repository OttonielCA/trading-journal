import { cache } from "react";
import { db } from "./db";
import { requireUser } from "./supabase/server";
import type { SymbolAlias, SymbolAliases, SymbolSpecs } from "./instruments";

/**
 * Per-user onboarding profile. Every read/write is scoped by `user_id`: the
 * connection runs as the postgres role and bypasses RLS, so this scoping IS
 * the authorization boundary (same contract as lib/db.ts).
 */

export type ExperienceLevel = "new" | "lt_1y" | "1_3y" | "3_5y" | "5y_plus";
export type AccountType = "retail" | "funded" | "demo";
export type TradingStyle = "scalping" | "intraday" | "swing" | "position";
/** Which balance risk-% position sizing is calculated from. */
export type SizingBalance = "starting" | "current";

export interface Profile {
  user_id: string;
  display_name: string | null;
  experience_level: ExperienceLevel | null;
  account_type: AccountType | null;
  base_currency: string | null;
  /** Original account capital. */
  starting_balance: number | null;
  /** Account value as of `balance_as_of`; live balance adds later P&L. */
  current_balance: number | null;
  /** Unix seconds the current balance snapshot was taken. */
  balance_as_of: number | null;
  /** Which balance position sizing uses. */
  sizing_balance: SizingBalance;
  /** When the trader confirmed both balances; null = one-time dialog due. */
  balance_setup_completed_at: number | null;
  default_risk_percent: number | null;
  trading_style: TradingStyle | null;
  markets: string[];
  symbols: string[];
  hidden_symbols: string[];
  symbol_specs: SymbolSpecs;
  symbol_aliases: SymbolAliases;
  setups: string[];
  timeframes: string[];
  sessions: string[];
  goals: string[];
  goals_note: string | null;
  referral_source: string | null;
  extra: Record<string, unknown>;
  onboarding_step: number;
  onboarding_completed_at: number | null;
  created_at: number;
  updated_at: number;
}

/** Columns the wizard may write. Undefined keys are left untouched. */
export type ProfilePatch = Partial<
  Omit<Profile, "user_id" | "created_at" | "updated_at">
>;

/** Trade-form defaults carried by a profile. */
export interface ProfileDefaults {
  riskPercent: number | null;
  timeframe: string | null;
  session: string | null;
  setup: string | null;
}

export async function getProfile(userId: string): Promise<Profile | undefined> {
  const rows = await db()<Profile[]>`
    SELECT * FROM profiles WHERE user_id = ${userId}
  `;
  return rows[0];
}

/**
 * The signed-in user's profile, or null if the row does not exist yet (which
 * is how existing accounts are detected and sent through onboarding). Wrapped
 * in React `cache()` so a layout gate and a page share one query per request.
 */
export const getCurrentProfile = cache(
  async (): Promise<Profile | null> => {
    const user = await requireUser();
    return (await getProfile(user.id)) ?? null;
  }
);

/**
 * Persists one wizard step. Upserts so the resume row appears as soon as the
 * first step is saved, and `onboarding_step` records where to resume.
 */
export async function upsertProfileStep(
  userId: string,
  step: number,
  patch: ProfilePatch
): Promise<void> {
  const insert: Record<string, unknown> = {
    user_id: userId,
    onboarding_step: step,
    ...cleanPatch(patch),
  };
  const update: Record<string, unknown> = {
    onboarding_step: step,
    ...cleanPatch(patch),
  };

  await db()`
    INSERT INTO profiles ${db()(insert)}
    ON CONFLICT (user_id) DO UPDATE SET
      ${db()(update)},
      updated_at = EXTRACT(EPOCH FROM now())
  `;
}

/** Stamps completion so the app-shell gate stops redirecting. */
export async function completeOnboarding(
  userId: string,
  finalStep: number
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await db()`
    INSERT INTO profiles ${db()({
      user_id: userId,
      onboarding_step: finalStep,
      onboarding_completed_at: now,
    })}
    ON CONFLICT (user_id) DO UPDATE SET
      onboarding_step = EXCLUDED.onboarding_step,
      onboarding_completed_at = EXCLUDED.onboarding_completed_at,
      updated_at = EXTRACT(EPOCH FROM now())
  `;
}

export interface AccountSettings {
  base_currency: string;
  starting_balance: number;
  current_balance: number;
  sizing_balance: SizingBalance;
  /** Omitted to leave the stored default risk untouched. */
  default_risk_percent?: number | null;
}

/**
 * Updates the account fields edited from Settings or the one-time balance
 * dialog. Saving re-anchors `balance_as_of` to now: the trader is asserting
 * what the account is worth right now, so only later trades move the live
 * balance. Stamps `balance_setup_completed_at` so the dialog stops appearing.
 */
export async function updateAccountSettings(
  userId: string,
  settings: AccountSettings
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  if (settings.default_risk_percent === undefined) {
    await db()`
      UPDATE profiles
      SET base_currency = ${settings.base_currency},
          starting_balance = ${settings.starting_balance},
          current_balance = ${settings.current_balance},
          balance_as_of = ${now},
          sizing_balance = ${settings.sizing_balance},
          balance_setup_completed_at = COALESCE(balance_setup_completed_at, ${now}),
          updated_at = EXTRACT(EPOCH FROM now())
      WHERE user_id = ${userId}
    `;
    return;
  }
  await db()`
    UPDATE profiles
    SET base_currency = ${settings.base_currency},
        starting_balance = ${settings.starting_balance},
        current_balance = ${settings.current_balance},
        balance_as_of = ${now},
        sizing_balance = ${settings.sizing_balance},
        balance_setup_completed_at = COALESCE(balance_setup_completed_at, ${now}),
        default_risk_percent = ${settings.default_risk_percent},
        updated_at = EXTRACT(EPOCH FROM now())
    WHERE user_id = ${userId}
  `;
}

/** Stamps the balance dialog as seen without touching the balances. */
export async function markBalanceSetupSeen(userId: string): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await db()`
    UPDATE profiles
    SET balance_setup_completed_at = COALESCE(balance_setup_completed_at, ${now}),
        updated_at = EXTRACT(EPOCH FROM now())
    WHERE user_id = ${userId}
  `;
}

/**
 * Enables or disables a symbol chip. Enabling adds it to `symbols` and clears
 * any hide; disabling removes it from `symbols` and hides it. Both are
 * idempotent and keep the arrays duplicate-free.
 */
export async function setSymbolEnabled(
  userId: string,
  symbol: string,
  enabled: boolean
): Promise<void> {
  const sym = symbol.trim().toUpperCase();
  if (!sym) return;

  if (enabled) {
    await db()`
      UPDATE profiles
      SET symbols = CASE
            WHEN ${sym} = ANY(symbols) THEN symbols
            ELSE array_append(symbols, ${sym})
          END,
          hidden_symbols = array_remove(hidden_symbols, ${sym}),
          updated_at = EXTRACT(EPOCH FROM now())
      WHERE user_id = ${userId}
    `;
  } else {
    await db()`
      UPDATE profiles
      SET symbols = array_remove(symbols, ${sym}),
          hidden_symbols = CASE
            WHEN ${sym} = ANY(hidden_symbols) THEN hidden_symbols
            ELSE array_append(hidden_symbols, ${sym})
          END,
          updated_at = EXTRACT(EPOCH FROM now())
      WHERE user_id = ${userId}
    `;
  }
}

/** Replaces the per-symbol contract-size/lot-step overrides. */
export async function setSymbolSpecs(
  userId: string,
  specs: SymbolSpecs
): Promise<void> {
  await db()`
    UPDATE profiles
    SET symbol_specs = ${JSON.stringify(specs)}::jsonb,
        updated_at = EXTRACT(EPOCH FROM now())
    WHERE user_id = ${userId}
  `;
}

/**
 * Records (or overwrites) the alias → canonical symbol + market mapping for
 * one ticker. Merges into the existing map so earlier aliases are preserved.
 */
export async function setSymbolAlias(
  userId: string,
  alias: string,
  mapping: SymbolAlias
): Promise<void> {
  const key = alias.trim().toUpperCase();
  if (!key || !mapping.symbol) return;
  const patch = JSON.stringify({ [key]: mapping });
  await db()`
    UPDATE profiles
    SET symbol_aliases = symbol_aliases || ${patch}::jsonb,
        updated_at = EXTRACT(EPOCH FROM now())
    WHERE user_id = ${userId}
  `;
}

/** Drops undefined/NaN members so postgres.js never emits a bad assignment. */
function cleanPatch(patch: ProfilePatch): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (typeof value === "number" && !Number.isFinite(value)) continue;
    out[key] = value;
  }
  return out;
}
