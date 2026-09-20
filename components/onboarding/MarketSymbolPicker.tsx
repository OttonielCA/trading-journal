"use client";

import { useMemo, useState } from "react";
import { MARKETS, SYMBOLS_BY_MARKET } from "@/lib/options";

const ALL_KNOWN = new Set(Object.values(SYMBOLS_BY_MARKET).flat());

/**
 * Combined market + symbol picker for onboarding. Symbols are filtered to the
 * selected markets so the list stays short; anything typed by hand is kept as
 * a custom value regardless of market. Writes `markets` and `symbols` hidden
 * inputs (one per value).
 */
export default function MarketSymbolPicker({
  marketsDefault = [],
  symbolsDefault = [],
}: {
  marketsDefault?: string[];
  symbolsDefault?: string[];
}) {
  const [markets, setMarkets] = useState<string[]>(marketsDefault);
  const [symbols, setSymbols] = useState<string[]>(symbolsDefault);
  const [custom, setCustom] = useState("");

  const available = useMemo(() => {
    const set = new Set<string>();
    for (const market of markets) {
      for (const symbol of SYMBOLS_BY_MARKET[market] ?? []) set.add(symbol);
    }
    return Array.from(set);
  }, [markets]);

  const knownSet = useMemo(() => new Set(available), [available]);
  // Selected values that aren't in the current option set: custom entries, or
  // symbols from a market the user just deselected.
  const extras = symbols.filter((symbol) => !knownSet.has(symbol));

  function toggleMarket(value: string) {
    setMarkets((prev) => {
      const next = prev.includes(value)
        ? prev.filter((v) => v !== value)
        : [...prev, value];
      const union = new Set(next.flatMap((m) => SYMBOLS_BY_MARKET[m] ?? []));
      // Drop symbols tied to a deselected market; keep custom values.
      setSymbols((current) =>
        current.filter((s) => !ALL_KNOWN.has(s) || union.has(s))
      );
      return next;
    });
  }

  function toggleSymbol(value: string) {
    setSymbols((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  function addCustom() {
    const value = custom.trim().toUpperCase();
    if (!value) return;
    setSymbols((prev) => (prev.includes(value) ? prev : [...prev, value]));
    setCustom("");
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="spec-label mb-2 block">Markets</span>
        <div className="flex flex-wrap gap-1.5">
          {MARKETS.map((market) => (
            <button
              key={market.value}
              type="button"
              aria-pressed={markets.includes(market.value)}
              data-active={markets.includes(market.value)}
              onClick={() => toggleMarket(market.value)}
              className="chip min-h-9"
            >
              {market.label}
            </button>
          ))}
        </div>
        {markets.map((market) => (
          <input key={market} type="hidden" name="markets" value={market} />
        ))}
      </div>

      <div>
        <span className="spec-label mb-2 block">
          Symbols <span className="text-dim">/ pick a few</span>
        </span>
        {available.length === 0 && extras.length === 0 ? (
          <p className="text-xs leading-relaxed text-dim">
            Pick a market above to see symbols, or type your own.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {[...available, ...extras].map((symbol) => (
              <button
                key={symbol}
                type="button"
                aria-pressed={symbols.includes(symbol)}
                data-active={symbols.includes(symbol)}
                onClick={() => toggleSymbol(symbol)}
                className="chip min-h-9"
              >
                {symbol}
              </button>
            ))}
          </div>
        )}

        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={custom}
            onChange={(e) => setCustom(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder="Add a symbol"
            className="field min-h-10 text-sm"
          />
          <button
            type="button"
            onClick={addCustom}
            className="btn min-h-10 shrink-0"
          >
            Add
          </button>
        </div>

        {symbols.map((symbol) => (
          <input key={symbol} type="hidden" name="symbols" value={symbol} />
        ))}
      </div>
    </div>
  );
}
