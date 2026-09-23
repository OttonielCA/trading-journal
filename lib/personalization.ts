import type {
  AccountType,
  ExperienceLevel,
  Profile,
  ProfileDefaults,
  SizingBalance,
  TradingStyle,
} from "./profile";
import { buildFormOptions, type FormOptions, type FrequencyLists } from "./options";
import { FX_RATES_TO_USD, type SymbolAliases, type SymbolSpecs } from "./instruments";
import { liveBalance, sizingBase } from "./balance";
import type { Trade } from "./db";

/**
 * Serializable form personalization derived from a profile + trade history.
 * Built on the server (in the `(app)` layout) and handed to client forms via
 * context. Pure data only — no server imports leak into the client bundle.
 */
export interface Personalization {
  defaults: ProfileDefaults;
  options: FormOptions;
  /** Balance risk-% sizing is calculated from (resolved live per preference). */
  accountBalance: number | null;
  /** Live current balance: snapshot + realized P&L since the snapshot. */
  currentBalance: number | null;
  /** Original account capital. */
  startingBalance: number | null;
  baseCurrency: string | null;
  /** Which balance the trader wants position sizing to use. */
  sizingBalance: SizingBalance;
  tradingStyle: TradingStyle | null;
  accountType: AccountType | null;
  experienceLevel: ExperienceLevel | null;
  /** Per-symbol contract-size/lot-step overrides from Settings. */
  symbolSpecs: SymbolSpecs;
  /** Per-user ticker → canonical symbol + market mappings. */
  symbolAliases: SymbolAliases;
  /** Symbols the trader hid; filtered out of every suggestion list. */
  hiddenSymbols: string[];
  /** Markets the trader selected; used to resolve unknown symbols' specs. */
  markets: string[];
  /** Approximate FX rates for quote→account conversion (USD-anchored). */
  rates: Record<string, number>;
}

/** Context a "Log similar" action copies into a new entry (prices left blank). */
export interface TradePrefill {
  symbol?: string;
  direction?: "long" | "short";
  timeframe?: string | null;
  session?: string | null;
  setup_type?: string | null;
  tags?: string | null;
  notes?: string | null;
}

export const EMPTY_FREQUENCY: FrequencyLists = {
  symbols: [],
  setups: [],
  timeframes: [],
  sessions: [],
};

const STYLE_TIMEFRAME: Record<TradingStyle, string> = {
  scalping: "M5",
  intraday: "H1",
  swing: "H4",
  position: "D1",
};

/** Conservative default risk for funded accounts when the user didn't set one. */
const ACCOUNT_TYPE_RISK: Record<AccountType, number> = {
  funded: 0.5,
  retail: 1,
  demo: 1,
};

export function buildPersonalization(
  profile: Profile | null | undefined,
  frequency: FrequencyLists = EMPTY_FREQUENCY,
  pnlAfterSnapshot = 0
): Personalization {
  const styleTimeframe = profile?.trading_style
    ? STYLE_TIMEFRAME[profile.trading_style]
    : null;
  const fallbackRisk = profile?.account_type
    ? ACCOUNT_TYPE_RISK[profile.account_type]
    : null;

  const startingBalance = profile?.starting_balance ?? null;
  const currentBalance = liveBalance(
    startingBalance,
    profile?.current_balance ?? null,
    pnlAfterSnapshot
  );
  const sizingBalance: SizingBalance = profile?.sizing_balance ?? "current";

  return {
    defaults: {
      riskPercent: profile?.default_risk_percent ?? fallbackRisk,
      timeframe: profile?.timeframes?.[0] ?? styleTimeframe,
      session: profile?.sessions?.[0] ?? null,
      setup: profile?.setups?.[0] ?? null,
    },
    options: buildFormOptions(profile, frequency),
    accountBalance: sizingBase(startingBalance, currentBalance, sizingBalance),
    currentBalance,
    startingBalance,
    baseCurrency: profile?.base_currency ?? null,
    sizingBalance,
    tradingStyle: profile?.trading_style ?? null,
    accountType: profile?.account_type ?? null,
    experienceLevel: profile?.experience_level ?? null,
    symbolSpecs: profile?.symbol_specs ?? {},
    symbolAliases: profile?.symbol_aliases ?? {},
    hiddenSymbols: profile?.hidden_symbols ?? [],
    markets: profile?.markets ?? [],
    rates: FX_RATES_TO_USD,
  };
}

/** Copies the reusable context of a trade into a new-entry prefill. */
export function tradePrefill(trade: Trade): TradePrefill {
  return {
    symbol: trade.symbol,
    direction: trade.direction,
    timeframe: trade.timeframe ?? null,
    session: trade.session ?? null,
    setup_type: trade.setup_type ?? null,
    tags: trade.tags ?? null,
    notes: trade.notes ?? null,
  };
}
