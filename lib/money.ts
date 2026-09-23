/**
 * Account-currency money formatting. P&L, balances, risk amounts and totals are
 * denominated in the account's base currency; instrument *prices* are not (they
 * quote in the instrument's own currency), so only money helpers live here.
 */

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
  AUD: "A$",
  CAD: "C$",
  CHF: "CHF ",
  NZD: "NZ$",
};

/** Symbol (or code) for a currency; defaults to USD when unknown/absent. */
export function currencySymbol(currency?: string | null): string {
  const code = (currency ?? "USD").trim().toUpperCase();
  return CURRENCY_SYMBOLS[code] ?? (code ? `${code} ` : "$");
}

/**
 * Money in the account's base currency. `sign` forces a leading `+` on
 * positives (for P&L); negatives always keep their `-`.
 */
export function formatMoney(
  value: number,
  currency?: string | null,
  opts: { sign?: boolean; digits?: number } = {}
): string {
  const digits = opts.digits ?? 2;
  const sign = value < 0 ? "-" : opts.sign && value > 0 ? "+" : "";
  return `${sign}${currencySymbol(currency)}${Math.abs(value).toFixed(digits)}`;
}

/** Short, bounded money label for cramped surfaces (calendar cells, meta). */
export function formatCompactMoney(
  value: number,
  currency?: string | null
): string {
  const sym = currencySymbol(currency);
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  const a = Math.abs(value);
  if (a < 1_000) return `${sign}${sym}${Math.round(a)}`;
  if (a < 10_000) return `${sign}${sym}${(a / 1_000).toFixed(1)}K`;
  if (a < 1_000_000) return `${sign}${sym}${Math.round(a / 1_000)}K`;
  if (a < 1_000_000_000) return `${sign}${sym}${(a / 1_000_000).toFixed(1)}M`;
  return `${sign}${sym}${(a / 1_000_000_000).toFixed(1)}B`;
}
