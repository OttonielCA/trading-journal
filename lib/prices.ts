/**
 * Server-side current-price fetching for the close-at-market flow.
 * Crypto -> Binance public API; metals/forex -> Yahoo Finance chart API.
 * Returns null when no source succeeds so callers can fall back to manual.
 */

const CRYPTO_PREFIXES =
  /^(BTC|ETH|SOL|XRP|DOGE|BNB|ADA|AVAX|LTC|LINK|DOT|ATOM|XLM|TRX|XMR|BCH|ETC|FIL|NEAR|ARB|OP|SUI|PEPE|SHIB)/;

const TIMEOUT_MS = 6000;

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) trading-journal/1.0",
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

async function fetchBinance(pair: string): Promise<number | null> {
  try {
    const data = (await fetchJson(
      `https://api.binance.com/api/v3/ticker/price?symbol=${pair}`
    )) as { price?: string };
    const price = parseFloat(data.price ?? "");
    return Number.isFinite(price) ? price : null;
  } catch {
    return null;
  }
}

async function fetchYahoo(tickers: string[]): Promise<number | null> {
  for (const ticker of tickers) {
    try {
      const data = (await fetchJson(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
          ticker
        )}?interval=1m&range=1d`
      )) as {
        chart?: {
          result?: {
            meta?: { regularMarketPrice?: number };
          }[];
        };
      };
      const price = data.chart?.result?.[0]?.meta?.regularMarketPrice;
      if (typeof price === "number" && Number.isFinite(price) && price > 0) {
        return price;
      }
    } catch {
      continue;
    }
  }
  return null;
}

export interface PriceQuote {
  price: number;
  source: string;
}

export async function fetchPrice(rawSymbol: string): Promise<PriceQuote | null> {
  const s = rawSymbol.trim().toUpperCase().split(/[.\-^]/)[0];
  if (!s) return null;

  if (CRYPTO_PREFIXES.test(s)) {
    const pair = s.endsWith("USDT") ? s : s.replace(/USD$/, "USDT");
    const price = await fetchBinance(pair);
    if (price != null) return { price, source: "binance" };
  }

  const tickers: string[] = [];
  if (s.startsWith("XAU")) tickers.push("XAUUSD=X", "GC=F");
  else if (s.startsWith("XAG")) tickers.push("XAGUSD=X", "SI=F");
  else if (s.length === 6 && s.endsWith("USD") && !s.startsWith("USD"))
    tickers.push(`${s}=X`);
  else tickers.push(s);

  const price = await fetchYahoo(tickers);
  if (price != null) return { price, source: "yahoo" };

  if (CRYPTO_PREFIXES.test(s)) {
    // One more shot via Yahoo for exotic crypto pairs
    const fallback = await fetchYahoo([`${s}=X`]);
    if (fallback != null) return { price: fallback, source: "yahoo" };
  }

  return null;
}
