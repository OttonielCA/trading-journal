import type { Profile } from "./profile";

/**
 * Canonical option lists, shared by the onboarding wizard and the trade forms.
 * The wizard persists selections into a profile; the forms read them back so
 * the app speaks the trader's language instead of a fixed preset list.
 */

export interface Option {
  value: string;
  label: string;
}

export const EXPERIENCE_LEVELS: Option[] = [
  { value: "new", label: "New" },
  { value: "lt_1y", label: "< 1 year" },
  { value: "1_3y", label: "1–3 years" },
  { value: "3_5y", label: "3–5 years" },
  { value: "5y_plus", label: "5+ years" },
];

export const ACCOUNT_TYPES: Option[] = [
  { value: "retail", label: "Retail" },
  { value: "funded", label: "Funded (prop)" },
  { value: "demo", label: "Demo only" },
];

export const TRADING_STYLES: Option[] = [
  { value: "scalping", label: "Scalping" },
  { value: "intraday", label: "Intraday" },
  { value: "swing", label: "Swing" },
  { value: "position", label: "Position" },
];

export const MARKETS: Option[] = [
  { value: "fx", label: "FX" },
  { value: "indices", label: "Indices" },
  { value: "stocks", label: "Stocks" },
  { value: "crypto", label: "Crypto" },
  { value: "futures", label: "Futures" },
  { value: "commodities", label: "Commodities" },
];

/** Suggested symbols per market, offered as chips in the wizard. */
export const SYMBOLS_BY_MARKET: Record<string, string[]> = {
  fx: ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "USDCHF"],
  indices: ["US500", "NAS100", "US30", "GER40", "UK100"],
  stocks: ["AAPL", "TSLA", "NVDA", "MSFT", "AMZN"],
  crypto: ["BTCUSD", "ETHUSD", "SOLUSD"],
  futures: ["ES", "NQ", "CL", "GC"],
  commodities: ["XAUUSD", "XAGUSD", "USOIL"],
};

export const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "AUD",
  "CAD",
  "CHF",
  "NZD",
] as const;

/** Which balance position-sizing risk % is calculated from. */
export const SIZING_BALANCE_OPTIONS: Option[] = [
  { value: "current", label: "Current balance" },
  { value: "starting", label: "Original balance" },
];

export const GOALS: Option[] = [
  { value: "journal_consistently", label: "Journal consistently" },
  { value: "see_numbers", label: "See my numbers" },
  { value: "fix_discipline", label: "Fix discipline" },
  { value: "track_funded", label: "Track a funded account" },
];

export const REFERRAL_SOURCES: Option[] = [
  { value: "search", label: "Search" },
  { value: "youtube", label: "YouTube" },
  { value: "x", label: "X / Twitter" },
  { value: "friend", label: "Friend" },
  { value: "community", label: "Community / Discord" },
  { value: "other", label: "Other" },
];

/** The form's original presets — used as fallbacks when a profile is sparse. */
export const TIMEFRAMES = [
  "M1",
  "M5",
  "M15",
  "M30",
  "H1",
  "H2",
  "H4",
  "H8",
  "D1",
  "W1",
  "MN",
];
export const SESSIONS = ["Asian", "London", "New York", "Overlap"];
export const SETUPS = ["Breakout", "Pullback", "Reversal", "Continuation", "Range"];
export const EMOTIONS = ["Calm", "Confident", "Anxious", "Fearful", "FOMO", "Revenge"];

function unique(values: (string | null | undefined)[]): string[] {
  return Array.from(new Set(values.filter((v): v is string => !!v && !!v.trim())));
}

/** Most-used values from the user's trade history, for ranking option lists. */
export interface FrequencyLists {
  symbols: string[];
  setups: string[];
  timeframes: string[];
  sessions: string[];
}

/**
 * Merges option sources in the order they should appear: what the trader
 * actually uses (history), then their onboarding answers, then the built-in
 * presets. `symbols` has no preset list, so it is history + profile only.
 */
export function buildFormOptions(
  profile?: Profile | null,
  frequency?: Partial<FrequencyLists> | null
): {
  symbols: string[];
  setups: string[];
  timeframes: string[];
  sessions: string[];
} {
  const hidden = new Set(profile?.hidden_symbols ?? []);
  return {
    symbols: unique([
      ...(frequency?.symbols ?? []),
      ...(profile?.symbols ?? []),
    ]).filter((symbol) => !hidden.has(symbol)),
    setups: unique([
      ...(frequency?.setups ?? []),
      ...(profile?.setups ?? []),
      ...SETUPS,
    ]),
    timeframes: unique([
      ...(frequency?.timeframes ?? []),
      ...(profile?.timeframes ?? []),
      ...TIMEFRAMES,
    ]),
    sessions: unique([
      ...(frequency?.sessions ?? []),
      ...(profile?.sessions ?? []),
      ...SESSIONS,
    ]),
  };
}

export type FormOptions = ReturnType<typeof buildFormOptions>;
