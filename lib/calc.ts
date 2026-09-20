/**
 * Shared trade metric calculations used by manual entry, edits, the
 * ingestion API and the close-at-market action. Pure functions only.
 */

import {
  convertToAccount,
  FX_RATES_TO_USD,
  instrumentSpec,
  quoteCurrency,
  type InstrumentSpec,
} from "./instruments";

export function normalizeSymbol(symbol: string): string {
  const s = symbol.trim().toUpperCase();
  // Strip broker suffixes like "XAUUSD.a" / "EURUSD-ecn"
  return s.split(/[.\-^]/)[0] || s;
}

export interface TradeMetricsInput {
  direction: "long" | "short";
  entry_price: number;
  exit_price?: number | null;
  lot_size?: number | null;
  stop_loss_price?: number | null;
  take_profit_price?: number | null;
  risk_percent?: number | null;
}

export interface TradeMetrics {
  pnl: number | null;
  pips: number | null;
  risk_reward_ratio: number | null;
  risk_amount: number | null;
  r_multiple: number | null;
}

export function computeMetrics(
  t: TradeMetricsInput & {
    symbol?: string;
    contractSize?: number;
    /** Account base currency; money figures are converted into it. */
    accountCurrency?: string | null;
    /** Rates to convert the instrument's quote currency into the account's. */
    rates?: Record<string, number>;
  }
): TradeMetrics {
  const key = t.symbol ?? "";
  const size = t.contractSize ?? instrumentSpec(key).contractSize;
  // Results below come out in the instrument's quote currency; convert once.
  const quote = quoteCurrency(key);
  const rates = t.rates ?? FX_RATES_TO_USD;
  const account = t.accountCurrency;
  const toAccount = (value: number) =>
    convertToAccount(value, quote, account, rates);
  const dir = t.direction === "long" ? 1 : -1;

  const pnl =
    t.exit_price != null && t.lot_size
      ? toAccount((t.exit_price - t.entry_price) * dir * t.lot_size * size)
      : null;

  // Unitless price movement — pips and R:R are ratios, never converted.
  const pips =
    t.exit_price != null ? (t.exit_price - t.entry_price) * dir : null;

  let risk_reward_ratio: number | null = null;
  if (t.stop_loss_price != null && t.take_profit_price != null) {
    const risk = (t.entry_price - t.stop_loss_price) * dir;
    const reward = (t.take_profit_price - t.entry_price) * dir;
    risk_reward_ratio = risk > 0 ? reward / risk : null;
  }

  let risk_amount: number | null = null;
  if (t.stop_loss_price != null && t.lot_size) {
    const sl_distance = (t.entry_price - t.stop_loss_price) * dir;
    risk_amount = toAccount(
      Math.abs(sl_distance * t.lot_size * size)
    );
  }

  // Classic R: profit divided by the money actually risked (stop distance ×
  // lot size). A trade that loses its full stop is always -1R regardless of
  // the declared risk percent, so a $1000 stop risk losing $400 reads -0.40R.
  // `risk_percent` is display-only context and does not scale R.
  const r_multiple =
    pnl != null && risk_amount != null && risk_amount > 0
      ? pnl / risk_amount
      : null;

  return { pnl, pips, risk_reward_ratio, risk_amount, r_multiple };
}

export interface RiskMoneyInput {
  symbol: string;
  direction: "long" | "short";
  entry_price: number;
  stop_loss_price: number;
  /** Money to risk if the stop is hit, in the account's currency. */
  riskMoney: number;
  /** Account base currency; `riskMoney` is expressed in it. */
  accountCurrency?: string | null;
  /** Rates to convert the account currency into the instrument's quote. */
  rates?: Record<string, number>;
  /** Resolved instrument spec; falls back to the built-in table. */
  spec?: InstrumentSpec;
  /** Primary market, used only for the spec fallback. */
  market?: string | null;
}

/**
 * Position size that risks exactly `riskMoney` if the stop is hit:
 * riskMoney ÷ (stop distance × contract size). `riskMoney` is in the account
 * currency, so it is converted into the instrument's quote currency first
 * (the unit the contract size is expressed in); without that, sizing on a
 * non-account-quoted pair would be off by the FX rate. Lots are kept precise
 * so the realized risk matches the target; a per-instrument lot step (when
 * set) rounds down for brokers that require it. Returns null on invalid
 * inputs (e.g. a stop on the wrong side of entry).
 */
export function lotsForRiskMoney(t: RiskMoneyInput): number | null {
  const spec = t.spec ?? instrumentSpec(t.symbol, t.market);
  const dir = t.direction === "long" ? 1 : -1;
  const stopDistance = (t.entry_price - t.stop_loss_price) * dir;
  if (!(stopDistance > 0) || !(t.riskMoney > 0)) return null;

  const quote = quoteCurrency(t.symbol);
  const rates = t.rates ?? FX_RATES_TO_USD;
  // Account currency → quote currency, the inverse of the reporting direction.
  const riskInQuote = convertToAccount(
    t.riskMoney,
    t.accountCurrency ?? quote,
    quote,
    rates
  );

  const valuePerLot = stopDistance * spec.contractSize;
  if (!(valuePerLot > 0)) return null;

  let lots = riskInQuote / valuePerLot;
  if (!Number.isFinite(lots) || lots <= 0) return null;

  if (spec.lotStep > 0) {
    lots = Math.floor(lots / spec.lotStep) * spec.lotStep;
  }
  if (spec.minLot > 0 && lots < spec.minLot) lots = spec.minLot;

  // Trim floating-point noise without changing the risk materially.
  lots = Math.round(lots * 1e6) / 1e6;
  return lots > 0 ? lots : null;
}

/** Approximate trading session derived from the time of day (UTC). */
export function deriveSession(entryTimeUnixSeconds?: number): string {
  const ts = entryTimeUnixSeconds ?? Math.floor(Date.now() / 1000);
  const hour = new Date(ts * 1000).getUTCHours();
  if (hour >= 12 && hour < 21) return "New York";
  if (hour >= 7 && hour < 12) return "London";
  if (hour >= 0 && hour < 7) return "Asia";
  return "Sydney";
}

const CRYPTO_PREFIXES =
  /^(BTC|ETH|SOL|XRP|DOGE|BNB|ADA|AVAX|LTC|LINK|DOT|ATOM|XLM|TRX|XMR|BCH|ETC|FIL|NEAR|ARB|OP|SUI|PEPE|SHIB)/;

/** Maps a raw broker symbol to a TradingView-resolvable symbol. */
export function toExchangeSymbol(symbol: string): string {
  const s = normalizeSymbol(symbol);
  if (CRYPTO_PREFIXES.test(s)) {
    return s.endsWith("USDT") ? `BINANCE:${s}` : `BINANCE:${s.replace(/USD$/, "USDT")}`;
  }
  if (
    s.startsWith("XAU") ||
    s.startsWith("XAG") ||
    (s.length === 6 && s.endsWith("USD"))
  ) {
    return `OANDA:${s}`;
  }
  return s;
}

/** Template link to the symbol's interactive TradingView chart. */
export function autoChartUrl(symbol: string): string {
  return `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(
    toExchangeSymbol(symbol)
  )}`;
}
