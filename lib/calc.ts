/**
 * Shared trade metric calculations used by manual entry, edits, the
 * ingestion API and the close-at-market action. Pure functions only.
 */

// Contract size (units per 1.0 standard lot) used for P&L math.
const CONTRACT_SIZES: Record<string, number> = {
  XAUUSD: 100,
  XAGUSD: 5000,
  EURUSD: 100000,
  GBPUSD: 100000,
  USDJPY: 100000,
  USDCHF: 100000,
  AUDUSD: 100000,
  NZDUSD: 100000,
  USDCAD: 100000,
  USOIL: 1000,
  BTCUSD: 1,
  ETHUSD: 1,
};

export function normalizeSymbol(symbol: string): string {
  const s = symbol.trim().toUpperCase();
  // Strip broker suffixes like "XAUUSD.a" / "EURUSD-ecn"
  return s.split(/[.\-^]/)[0] || s;
}

export function contractSize(symbol: string): number {
  const s = normalizeSymbol(symbol);
  if (CONTRACT_SIZES[s] !== undefined) return CONTRACT_SIZES[s];
  // Heuristics for suffixed/unknown broker symbols
  if (s.includes("XAU")) return 100;
  if (s.includes("XAG")) return 5000;
  if (s.includes("BTC")) return 1;
  if (s.includes("ETH")) return 1;
  if (/(OIL|WTI|BRENT)/.test(s)) return 1000;
  return 100000;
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
  t: TradeMetricsInput & { symbol?: string }
): TradeMetrics {
  const size = t.symbol ? contractSize(t.symbol) : 100000;
  const dir = t.direction === "long" ? 1 : -1;

  const pnl =
    t.exit_price != null && t.lot_size
      ? (t.exit_price - t.entry_price) * dir * t.lot_size * size
      : null;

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
    risk_amount = Math.abs(sl_distance * t.lot_size * size);
  }

  // R is expressed in a fixed 1%-of-account risk unit rather than always
  // normalising the trade's own stop to -1R. A trade that risks `risk_percent`
  // percent and loses its full stop therefore reads -risk_percent R (e.g. a
  // 0.5%-risk stop-out is -0.50R). Defaults to 1 (classic R) when risk percent
  // is absent.
  const r_unit =
    t.risk_percent != null && t.risk_percent > 0 ? t.risk_percent : 1;
  const r_multiple =
    pnl != null && risk_amount != null && risk_amount > 0
      ? (pnl / risk_amount) * r_unit
      : null;

  return { pnl, pips, risk_reward_ratio, risk_amount, r_multiple };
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
