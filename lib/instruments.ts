/**
 * Instrument metadata used for position sizing and P&L. Contract size is the
 * units per 1.0 standard lot; lot step (0 = exact) and min lot are optional
 * broker constraints. Per-symbol overrides (from a profile) win over the
 * built-in table, which wins over heuristics and the market fallback.
 *
 * Every spec is quoted in a currency (`quoteCurrency`): P&L and risk come out
 * in that currency, so they must be converted to the account's base currency
 * with `convertToAccount` before being shown or stored. For non-FX markets the
 * quote is USD by convention; spot FX uses the pair's last three letters.
 *
 * Pure data + functions only — safe to import on the client.
 */

export interface InstrumentSpec {
  contractSize: number;
  /** Rounding increment for lots; 0 = exact (no rounding). */
  lotStep: number;
  /** Minimum tradeable lots; 0 = no minimum. */
  minLot: number;
}

/** Per-symbol overrides, keyed by normalized symbol. */
export type SymbolSpecs = Record<string, Partial<InstrumentSpec>>;

/** A user's mapping from a typed ticker to its canonical instrument + market. */
export interface SymbolAlias {
  /** Canonical symbol, e.g. "XAUUSD" for an alias of "XAU". */
  symbol: string;
  /** Market category key (see `MARKETS` in lib/options.ts), e.g. "commodities". */
  market: string;
}

/** Per-user aliases, keyed by normalized alias. */
export type SymbolAliases = Record<string, SymbolAlias>;

/**
 * Shown when a symbol can't be resolved to an exact instrument and the user
 * hasn't supplied the market. Kept here so the client form and the server
 * action share one message.
 */
export const UNTRACKED_SYMBOL_MESSAGE =
  "Add the market to the symbol you entered — e.g. XAU → XAUUSD.";

const DEFAULT_SPEC: InstrumentSpec = {
  contractSize: 100000,
  lotStep: 0,
  minLot: 0,
};

const BUILT_IN: Record<string, Partial<InstrumentSpec>> = {
  // FX (majors + common minors)
  EURUSD: { contractSize: 100000 },
  GBPUSD: { contractSize: 100000 },
  USDJPY: { contractSize: 100000 },
  USDCHF: { contractSize: 100000 },
  USDCAD: { contractSize: 100000 },
  AUDUSD: { contractSize: 100000 },
  NZDUSD: { contractSize: 100000 },
  EURGBP: { contractSize: 100000 },
  EURJPY: { contractSize: 100000 },
  GBPJPY: { contractSize: 100000 },
  AUDJPY: { contractSize: 100000 },
  EURAUD: { contractSize: 100000 },
  EURCAD: { contractSize: 100000 },
  EURCHF: { contractSize: 100000 },
  GBPAUD: { contractSize: 100000 },
  GBPCAD: { contractSize: 100000 },
  GBPCHF: { contractSize: 100000 },
  AUDCAD: { contractSize: 100000 },
  AUDNZD: { contractSize: 100000 },
  NZDCAD: { contractSize: 100000 },
  CADJPY: { contractSize: 100000 },
  CHFJPY: { contractSize: 100000 },
  // Metals
  XAUUSD: { contractSize: 100 },
  XAGUSD: { contractSize: 5000 },
  XPTUSD: { contractSize: 100 },
  XPDUSD: { contractSize: 100 },
  // Energy
  USOIL: { contractSize: 1000 },
  UKOIL: { contractSize: 1000 },
  WTIUSD: { contractSize: 1000 },
  BRENTUSD: { contractSize: 1000 },
  NATGAS: { contractSize: 10000 },
  XNGUSD: { contractSize: 10000 },
  // Indices (CFD, $1 per point)
  US500: { contractSize: 1 },
  SPX500: { contractSize: 1 },
  NAS100: { contractSize: 1 },
  US100: { contractSize: 1 },
  US30: { contractSize: 1 },
  DJ30: { contractSize: 1 },
  GER40: { contractSize: 1 },
  DE40: { contractSize: 1 },
  UK100: { contractSize: 1 },
  JP225: { contractSize: 1 },
  HK50: { contractSize: 1 },
  FRA40: { contractSize: 1 },
  AUS200: { contractSize: 1 },
  ES35: { contractSize: 1 },
  // Crypto
  BTCUSD: { contractSize: 1 },
  ETHUSD: { contractSize: 1 },
  SOLUSD: { contractSize: 1 },
  XRPUSD: { contractSize: 1 },
  ADAUSD: { contractSize: 1 },
  BNBUSD: { contractSize: 1 },
  DOGEUSD: { contractSize: 1 },
  LTCUSD: { contractSize: 1 },
  LINKUSD: { contractSize: 1 },
  DOTUSD: { contractSize: 1 },
  AVAXUSD: { contractSize: 1 },
  // Futures multipliers — traded in whole contracts (the multiplier is the
  // $ per point; a lot is one contract).
  ES: { contractSize: 50, lotStep: 1, minLot: 1 },
  MES: { contractSize: 5, lotStep: 1, minLot: 1 },
  NQ: { contractSize: 20, lotStep: 1, minLot: 1 },
  MNQ: { contractSize: 2, lotStep: 1, minLot: 1 },
  YM: { contractSize: 5, lotStep: 1, minLot: 1 },
  MYM: { contractSize: 0.5, lotStep: 1, minLot: 1 },
  RTY: { contractSize: 50, lotStep: 1, minLot: 1 },
  M2K: { contractSize: 5, lotStep: 1, minLot: 1 },
  CL: { contractSize: 1000, lotStep: 1, minLot: 1 },
  MCL: { contractSize: 100, lotStep: 1, minLot: 1 },
  GC: { contractSize: 100, lotStep: 1, minLot: 1 },
  MGC: { contractSize: 10, lotStep: 1, minLot: 1 },
  SI: { contractSize: 5000, lotStep: 1, minLot: 1 },
  SIL: { contractSize: 1000, lotStep: 1, minLot: 1 },
  NG: { contractSize: 10000, lotStep: 1, minLot: 1 },
  HG: { contractSize: 25000, lotStep: 1, minLot: 1 },
};

const CRYPTO_PREFIXES =
  /^(BTC|ETH|SOL|XRP|DOGE|BNB|ADA|AVAX|LTC|LINK|DOT|ATOM|XLM|TRX|XMR|BCH|ETC|FIL|NEAR|ARB|OP|SUI|PEPE|SHIB)/;

const INDEX_PATTERN =
  /(US500|SPX|NAS|US30|US100|DJ|GER|DE40|UK100|JP225|HK50|FRA|AUS200|ES35)/;

const MARKET_DEFAULTS: Record<string, Partial<InstrumentSpec>> = {
  fx: { contractSize: 100000 },
  commodities: { contractSize: 100 },
  indices: { contractSize: 1 },
  stocks: { contractSize: 1 },
  crypto: { contractSize: 1 },
  futures: { contractSize: 1 },
};

/** Strips broker suffixes like "XAUUSD.a" / "EURUSD-ecn". */
export function normalizeSymbol(symbol: string): string {
  const s = symbol.trim().toUpperCase();
  return s.split(/[.\-^]/)[0] || s;
}

/** True when the symbol is an exact entry in the built-in instrument table. */
export function isBuiltInSymbol(symbol: string): boolean {
  return Object.prototype.hasOwnProperty.call(BUILT_IN, normalizeSymbol(symbol));
}

/**
 * The stored alias for `symbol`, if any. Per-user and sourced from the
 * profile; resolves a ticker like "XAU" to its canonical "XAUUSD" + market.
 */
export function resolveSymbolAlias(
  symbol: string,
  aliases?: SymbolAliases | null
): SymbolAlias | null {
  const key = normalizeSymbol(symbol);
  const hit = aliases?.[key];
  if (!hit || !hit.symbol) return null;
  return { symbol: normalizeSymbol(hit.symbol), market: hit.market };
}

/** Every built-in instrument key, normalized. */
export const BUILT_IN_SYMBOLS: string[] = Object.keys(BUILT_IN);

/**
 * Ordered markets a bare ticker most likely belongs to, used to pre-fill the
 * Market field. Order matters: more specific patterns win (`EURUSD` is fx,
 * `US500` is indices, `ES` is a futures contract).
 */
const MARKET_HINTS: Array<[RegExp, string]> = [
  [/^(XAU|XAG|XPT|XPD)/, "commodities"],
  [/^(USOIL|UKOIL|WTI|BRENT|NATGAS|XNG)/, "commodities"],
  [
    /^(BTC|ETH|SOL|XRP|ADA|BNB|DOGE|LTC|LINK|DOT|AVAX|XLM|TRX|XMR|BCH|ETC|ATOM|NEAR|ARB|OP|SUI|PEPE|SHIB)/,
    "crypto",
  ],
  [/^(US500|SPX|NAS|US30|US100|DJ|GER|DE40|UK100|JP225|HK50|FRA|AUS200|ES35)/, "indices"],
  [/^(ES|MES|NQ|MNQ|YM|MYM|RTY|M2K|CL|MCL|GC|MGC|SI|SIL|NG|HG)$/, "futures"],
  [/^[A-Z]{6}$/, "fx"],
];

/** Best-guess market category key for a ticker, or null when unrecognizable. */
export function guessMarket(symbol: string): string | null {
  const key = normalizeSymbol(symbol);
  if (!key) return null;
  for (const [pattern, market] of MARKET_HINTS) {
    if (pattern.test(key)) return market;
  }
  return null;
}

/**
 * Ordered, de-duplicated symbols that `symbol` is a prefix of, primary list
 * first (the trader's own symbols — most-used-first), then the fallback list
 * (built-ins). The exact input itself is excluded.
 */
export function symbolCandidates(
  symbol: string,
  primary: Iterable<string>,
  fallback?: Iterable<string>,
  limit = 8
): string[] {
  const key = normalizeSymbol(symbol);
  if (!key) return [];
  const seen = new Set<string>([key]);
  const out: string[] = [];
  const add = (source?: Iterable<string>) => {
    if (!source) return;
    for (const candidate of source) {
      if (out.length >= limit) return;
      const c = normalizeSymbol(candidate);
      if (!c || seen.has(c) || !c.startsWith(key)) continue;
      seen.add(c);
      out.push(c);
    }
  };
  add(primary);
  if (out.length < limit) add(fallback);
  return out;
}

/**
 * The real symbol an abbreviation expands to. Prefers the trader's own symbols
 * (top, most-used-first); falls back to a *unique* built-in match. `isAcceptable`
 * lets the caller restrict to instruments the server will actually accept
 * (built-in, saved spec, or alias). Returns null when ambiguous or unknown.
 */
export function suggestCanonicalSymbol(
  symbol: string,
  primary: Iterable<string>,
  fallback?: Iterable<string>,
  isAcceptable: (candidate: string) => boolean = () => true
): string | null {
  const key = normalizeSymbol(symbol);
  if (!key) return null;
  const own = symbolCandidates(symbol, primary, undefined, 1000).filter(
    isAcceptable
  );
  if (own.length >= 1) return own[0];
  const builtIn = symbolCandidates(symbol, fallback ?? [], undefined, 1000).filter(
    isAcceptable
  );
  return builtIn.length === 1 ? builtIn[0] : null;
}

/**
 * Whether the app has an exact, unambiguous reading of `symbol` without the
 * user filling in a market: a built-in instrument, a per-symbol override the
 * trader saved, or a previously recorded alias. Anything else (a bare "XAU",
 * an ad-hoc stock ticker) is "untracked" and must be disambiguated once.
 */
export function isKnownInstrument(
  symbol: string,
  opts?: { symbolSpecs?: SymbolSpecs | null; aliases?: SymbolAliases | null }
): boolean {
  const key = normalizeSymbol(symbol);
  if (!key) return false;
  if (isBuiltInSymbol(key)) return true;
  if (opts?.symbolSpecs && Object.prototype.hasOwnProperty.call(opts.symbolSpecs, key)) {
    return true;
  }
  if (opts?.aliases && Object.prototype.hasOwnProperty.call(opts.aliases, key)) {
    return true;
  }
  return false;
}

function heuristic(key: string): Partial<InstrumentSpec> | undefined {
  if (key.includes("XAU")) return { contractSize: 100 };
  if (key.includes("XAG")) return { contractSize: 5000 };
  if (key.includes("XPT") || key.includes("XPD")) return { contractSize: 100 };
  if (/(OIL|WTI|BRENT)/.test(key)) return { contractSize: 1000 };
  if (/(NATGAS|XNG)/.test(key)) return { contractSize: 10000 };
  if (CRYPTO_PREFIXES.test(key)) return { contractSize: 1 };
  if (INDEX_PATTERN.test(key)) return { contractSize: 1 };
  return undefined;
}

/** An ambiguous six-letter ticker that only reads as FX (e.g. EURUSD). */
function looksLikeFxPair(key: string): boolean {
  return /^[A-Z]{6}$/.test(key);
}

/**
 * Resolves the spec for a symbol. Precedence: per-symbol override → built-in →
 * category heuristic (patterns that encode their own market, e.g. XAU, BTC, …)
 * → FX-pair guess (only when the market is unknown or `fx`) → market-category
 * default → FX fallback. Keeping the FX guess out of a known non-FX market
 * means a stock/futures ticker is never sized as a 100k-lot FX pair.
 */
export function instrumentSpec(
  symbol: string,
  market?: string | null,
  overrides?: SymbolSpecs | null
): InstrumentSpec {
  const key = normalizeSymbol(symbol);
  const knownMarket = market ? MARKET_DEFAULTS[market] : undefined;
  const fxGuess =
    !knownMarket || market === "fx"
      ? looksLikeFxPair(key)
        ? { contractSize: 100000 }
        : undefined
      : undefined;
  const base =
    BUILT_IN[key] ??
    heuristic(key) ??
    fxGuess ??
    knownMarket ??
    DEFAULT_SPEC;
  const override = overrides?.[key];
  return { ...DEFAULT_SPEC, ...base, ...(override ?? {}) };
}

/** Convenience: just the contract size for a symbol. */
export function contractSize(
  symbol: string,
  market?: string | null,
  overrides?: SymbolSpecs | null
): number {
  return instrumentSpec(symbol, market, overrides).contractSize;
}

/* ------------------------------------------------------------------ *
 * Currency conversion
 *
 * P&L and risk are produced in the instrument's quote currency. To size a
 * position against, or report risk in, the account's base currency they are
 * converted once, here, at the money boundary. Price-based figures (pips, R:R)
 * are unitless and never converted.
 * ------------------------------------------------------------------ */

const FIAT = ["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "NZD"];

const CRYPTO_QUOTES = /(USD|USDT|USDC|BUSD|EUR|GBP|JPY|BTC|ETH)$/;

/**
 * Approximate USD value of one unit of each currency. Static by design (no
 * network, no per-request cost); refresh periodically — sizing is only as
 * accurate as this table. `USD: 1` is the anchor.
 */
export const FX_RATES_TO_USD: Record<string, number> = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  JPY: 0.0067,
  AUD: 0.66,
  CAD: 0.73,
  CHF: 1.13,
  NZD: 0.61,
};

/** The currency an instrument's P&L is denominated in. */
export function quoteCurrency(symbol: string): string {
  const key = normalizeSymbol(symbol);
  // A 6-letter FX-style pair quotes in its last three letters.
  if (/^[A-Z]{6}$/.test(key)) {
    const quote = key.slice(3);
    if (FIAT.includes(quote)) return quote;
  }
  // Metals, energy, indices, crypto and futures are USD-denominated by
  // convention (XAUUSD, US500, BTCUSD, ES, …).
  if (CRYPTO_QUOTES.test(key) || key.includes("USD")) return "USD";
  return "USD";
}

/** True when the instrument's quote currency is the one asked for. */
export function isQuotedIn(symbol: string, currency: string): boolean {
  return quoteCurrency(symbol).toUpperCase() === currency.trim().toUpperCase();
}

export interface ConversionResult {
  /** `value` expressed in `to`. */
  value: number;
  /** False when a rate was missing and the value was left unconverted. */
  converted: boolean;
}

/**
 * Converts `value` (in `from`) to `to`. Identity when the currencies match or
 * when `to` is blank. Missing rates pass the value through unchanged and flag
 * `converted: false` so callers can warn instead of silently mis-sizing.
 */
export function convertToAccountDetailed(
  value: number,
  from: string,
  to: string | null | undefined,
  rates: Record<string, number> = FX_RATES_TO_USD
): ConversionResult {
  const src = from.trim().toUpperCase();
  const dst = (to ?? "").trim().toUpperCase();
  if (!dst || !src || src === dst) return { value, converted: true };

  const fromRate = rates[src];
  const toRate = rates[dst];
  if (!(fromRate > 0) || !(toRate > 0)) return { value, converted: false };
  // rate(X) = USD per 1 X, so A→USD = value×rate(A), USD→B = ÷rate(B).
  return { value: (value * fromRate) / toRate, converted: true };
}

/** Converts `value` (in `from`) to `to`; leaves it unchanged if no rate. */
export function convertToAccount(
  value: number,
  from: string,
  to: string | null | undefined,
  rates: Record<string, number> = FX_RATES_TO_USD
): number {
  return convertToAccountDetailed(value, from, to, rates).value;
}
