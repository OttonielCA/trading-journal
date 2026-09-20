"use client";

import { editTrade } from "@/app/actions";
import { Trade, TradeStatus } from "@/lib/db";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  fromLocalDatetimeInput,
  toLocalDatetimeInput,
} from "@/lib/dates";
import { EMOTIONS, MARKETS, SESSIONS, SETUPS, TIMEFRAMES } from "@/lib/options";
import {
  BUILT_IN_SYMBOLS,
  guessMarket,
  isKnownInstrument,
  resolveSymbolAlias,
  suggestCanonicalSymbol,
  symbolCandidates,
  UNTRACKED_SYMBOL_MESSAGE,
} from "@/lib/instruments";
import { usePersonalization } from "@/components/TradePersonalization";

interface EditTradeFormProps {
  trade: Trade;
}

const LOT_PRESETS = ["0.01", "0.1", "1.0", "5.0", "10.0"];
const STATUS_OPTIONS: { value: TradeStatus; label: string }[] = [
  { value: "planned", label: "Planned" },
  { value: "entered", label: "Entered" },
  { value: "not_entered", label: "No Entry" },
];

/** Keeps a trade's stored value visible even if it's not in the option list. */
function withCurrent(list: string[], current?: string | null): string[] {
  return current && !list.includes(current) ? [current, ...list] : list;
}

function Field({
  label,
  htmlFor,
  optional,
  children,
}: {
  label: string;
  htmlFor?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="spec-label mb-2 block">
        {label} {optional && <span className="text-dim">/ opt</span>}
      </label>
      {children}
    </div>
  );
}

export default function EditTradeForm({ trade }: EditTradeFormProps) {
  const router = useRouter();
  const personalization = usePersonalization();
  const timeframeOptions = withCurrent(
    personalization?.options.timeframes ?? TIMEFRAMES,
    trade.timeframe
  );
  const sessionOptions = withCurrent(
    personalization?.options.sessions ?? SESSIONS,
    trade.session
  );
  const setupOptions = withCurrent(
    personalization?.options.setups ?? SETUPS,
    trade.setup_type
  );
  const [direction, setDirection] = useState<"long" | "short">(
    trade.direction
  );
  const [symbol, setSymbol] = useState(trade.symbol);
  const [resolvedSymbol, setResolvedSymbol] = useState("");
  const [resolvedMarket, setResolvedMarket] = useState("");
  const symbolAliases = personalization?.symbolAliases ?? {};
  // The trader's own symbols first, then the built-in table as fallback.
  const ownSymbols = personalization?.options.symbols ?? [];
  const aliasMatch = resolveSymbolAlias(symbol, symbolAliases);
  const isServerKnown = (candidate: string) =>
    isKnownInstrument(candidate, {
      symbolSpecs: personalization?.symbolSpecs,
      aliases: symbolAliases,
    });
  const candidates = symbol.trim()
    ? symbolCandidates(symbol, ownSymbols, BUILT_IN_SYMBOLS)
    : [];
  // An exact instrument needs no mapping; an abbreviation of the trader's own
  // symbols (or a built-in) resolves itself, else a market is required.
  const knownSymbol = isKnownInstrument(symbol, {
    symbolSpecs: personalization?.symbolSpecs,
    aliases: symbolAliases,
  });
  const suggestedSymbol =
    symbol.trim().length >= 2 && !aliasMatch && !knownSymbol
      ? suggestCanonicalSymbol(
          symbol,
          ownSymbols,
          BUILT_IN_SYMBOLS,
          isServerKnown
        )
      : null;
  const needsMarket =
    symbol.trim().length >= 2 && !aliasMatch && !knownSymbol && !suggestedSymbol;
  const disambiguationReady =
    resolvedSymbol.trim().length > 0 && resolvedMarket.length > 0;
  const canSave = !needsMarket || disambiguationReady;

  /** The real symbol an input expands to (alias, known, or a unique stem). */
  function canonicalSymbol(value: string): string {
    const input = value.toUpperCase();
    if (input.trim().length < 2) return input;
    const alias = resolveSymbolAlias(input, symbolAliases);
    if (alias) return alias.symbol;
    if (isServerKnown(input)) return input;
    return (
      suggestCanonicalSymbol(input, ownSymbols, BUILT_IN_SYMBOLS, isServerKnown) ??
      input
    );
  }

  /** Records a full symbol and pre-fills the market guess unless already set. */
  function applyFullSymbol(value: string) {
    const canonical = value.toUpperCase();
    setResolvedSymbol(canonical);
    if (!resolvedMarket) {
      const guess = guessMarket(canonical);
      if (guess) setResolvedMarket(guess);
    }
  }

  /** Prefix-chip tap: adopt a known match, or pre-fill it as a pending mapping. */
  function chooseCandidate(candidate: string) {
    if (isServerKnown(candidate)) {
      setResolvedSymbol("");
      setResolvedMarket("");
      setSymbol(candidate);
      return;
    }
    setSymbol(candidate);
    setResolvedSymbol(candidate);
    setResolvedMarket(guessMarket(candidate) ?? "");
  }
  const [status, setStatus] = useState<TradeStatus>(trade.status ?? "entered");
  const [lotSize, setLotSize] = useState(
    trade.lot_size !== null && trade.lot_size !== undefined
      ? String(trade.lot_size)
      : ""
  );
  const [entryTime, setEntryTime] = useState("");
  const [exitTime, setExitTime] = useState("");
  const [showExitTime, setShowExitTime] = useState(false);

  useEffect(() => {
    // Seed the datetime inputs from the browser's zone after mount so SSR,
    // which runs in the server's zone, can't produce a hydration mismatch.
    const entry = toLocalDatetimeInput(trade.entry_time);
    /* eslint-disable react-hooks/set-state-in-effect -- browser-local values must be set after hydration */
    setEntryTime(entry);
    setExitTime(
      trade.exit_time != null ? toLocalDatetimeInput(trade.exit_time) : entry
    );
    setShowExitTime(trade.exit_time != null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [trade.entry_time, trade.exit_time]);

  async function handleSubmit(formData: FormData) {
    // Expand a saved alias / unique abbreviation before the server sees it.
    const rawSymbol = (formData.get("symbol") as string) || symbol;
    const canonical = canonicalSymbol(rawSymbol);
    if (canonical && canonical !== rawSymbol) formData.set("symbol", canonical);

    if (needsMarket && !disambiguationReady) {
      toast.error(UNTRACKED_SYMBOL_MESSAGE);
      return;
    }

    // Convert the local wall-clock fields to absolute Unix seconds here, where
    // the browser's timezone is known, so the server never has to guess.
    const nowUnix = Math.floor(Date.now() / 1000);
    const entryUnix = fromLocalDatetimeInput(entryTime) ?? nowUnix;
    formData.set("entry_time", String(entryUnix));
    // Always set exit_time: an epoch when the toggle is on, or an empty string
    // when it's off so the server can clear a previously saved exit time.
    const exitUnix = showExitTime ? fromLocalDatetimeInput(exitTime) : null;
    formData.set("exit_time", exitUnix != null ? String(exitUnix) : "");
    formData.set("status", status);
    if (resolvedSymbol) formData.set("resolved_symbol", resolvedSymbol);
    if (resolvedMarket) formData.set("resolved_market", resolvedMarket);

    const result = await editTrade(trade.id!, formData);
    if (!result.ok) {
      toast.error(result.error ?? "Couldn't update trade");
      return;
    }
    toast.success(`Trade #${trade.id} updated`);
    router.push(`/history/${trade.id}`);
  }

  return (
    <form
      action={handleSubmit}
      className="reg-marks @container border border-hair bg-panel p-5 sm:p-6"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2">
          <Field label="Symbol" htmlFor="symbol">
            <input
              type="text"
              id="symbol"
              name="symbol"
              required
              value={symbol}
              onChange={(e) => {
                setSymbol(e.target.value.toUpperCase());
                setResolvedSymbol("");
                setResolvedMarket("");
              }}
              onBlur={() => {
                // A saved alias or abbreviation of the trader's own symbols
                // defaults to its real symbol, without touching ambiguous stems.
                const canonical = canonicalSymbol(symbol);
                if (canonical && canonical !== symbol) {
                  setResolvedSymbol("");
                  setResolvedMarket("");
                  setSymbol(canonical);
                }
              }}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="field font-medium tracking-wide"
            />
            {needsMarket && (
              <p className="mt-2 font-data text-[11px] uppercase leading-relaxed tracking-[0.08em] text-loss">
                {UNTRACKED_SYMBOL_MESSAGE}
              </p>
            )}
            {aliasMatch && aliasMatch.symbol !== symbol && (
              <p className="mt-2 text-[11px] leading-relaxed text-dim">
                Saved as <span className="data">{aliasMatch.symbol}</span>
              </p>
            )}
            {suggestedSymbol && (
              <p className="mt-2 text-[11px] leading-relaxed text-dim">
                Saved as <span className="data">{suggestedSymbol}</span>
              </p>
            )}
          </Field>

          <div>
            <label className="spec-label mb-2 block">Direction</label>
            <div className="grid grid-cols-2 border border-hair">
              <button
                type="button"
                onClick={() => setDirection("long")}
                data-active={direction === "long"}
                className="min-h-11 font-data text-xs uppercase tracking-[0.14em] text-dim transition-colors data-[active=true]:bg-ink data-[active=true]:font-semibold data-[active=true]:text-page"
              >
                Long
              </button>
              <button
                type="button"
                onClick={() => setDirection("short")}
                data-active={direction === "short"}
                className="min-h-11 border-l border-hair font-data text-xs uppercase tracking-[0.14em] text-dim transition-colors data-[active=true]:bg-ink data-[active=true]:font-semibold data-[active=true]:text-page"
              >
                Short
              </button>
            </div>
            <input type="hidden" name="direction" value={direction} />
          </div>
        </div>

        {needsMarket && (
          <div className="border border-loss px-4 py-3">
            <p className="font-data text-xs uppercase tracking-[0.1em] text-loss">
              {UNTRACKED_SYMBOL_MESSAGE}
            </p>
            {candidates.length > 0 && (
              <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto">
                {candidates.map((candidate) => (
                  <button
                    key={candidate}
                    type="button"
                    onClick={() => chooseCandidate(candidate)}
                    data-active={resolvedSymbol === candidate}
                    className="chip shrink-0"
                  >
                    {candidate}
                  </button>
                ))}
              </div>
            )}
            <div className="mt-3 grid grid-cols-1 gap-4 @xl:grid-cols-2">
              <Field label="Full symbol" htmlFor="resolved_symbol">
                <input
                  type="text"
                  id="resolved_symbol"
                  value={resolvedSymbol}
                  onChange={(e) => applyFullSymbol(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  placeholder={candidates[0] ?? "XAUUSD"}
                  className="field font-medium tracking-wide"
                />
              </Field>
              <Field label="Market" htmlFor="resolved_market">
                <select
                  id="resolved_market"
                  value={resolvedMarket}
                  onChange={(e) => setResolvedMarket(e.target.value)}
                  className="field field-select"
                >
                  <option value="">—</option>
                  {MARKETS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </div>
        )}

        <div>
          <label className="spec-label mb-2 block">Status</label>
          <div className="grid grid-cols-3 border border-hair">
            {STATUS_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatus(option.value)}
                data-active={status === option.value}
                className="min-h-11 border-l border-hair font-data text-xs uppercase tracking-[0.14em] text-dim transition-colors first:border-l-0 data-[active=true]:bg-ink data-[active=true]:font-semibold data-[active=true]:text-page"
              >
                {option.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-dim">
            Planned = waiting for entry. No Entry = a valid setup that never
            triggered.
          </p>
        </div>

        <Field label="Entry Date / Time" htmlFor="entry_time">
          <input
            type="datetime-local"
            id="entry_time"
            value={entryTime}
            onChange={(e) => setEntryTime(e.target.value)}
            className="field"
          />
        </Field>

        {status === "entered" && (
          <>
            <button
              type="button"
              onClick={() => setShowExitTime((v) => !v)}
              className="flex w-full items-center gap-3 border border-hair px-3 py-3 text-left transition-colors"
            >
              <span
                className="flex h-5 w-5 items-center justify-center border border-hair-strong text-ink"
                aria-hidden
              >
                {showExitTime ? "✓" : ""}
              </span>
              <span className="spec-label-strong">Set close time</span>
            </button>

            {showExitTime && (
              <Field label="Close Date / Time" htmlFor="exit_time">
                <input
                  type="datetime-local"
                  id="exit_time"
                  value={exitTime}
                  onChange={(e) => setExitTime(e.target.value)}
                  className="field"
                />
              </Field>
            )}
          </>
        )}

        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-3">
          <Field label="Entry Price" htmlFor="entry_price">
            <input
              type="number"
              id="entry_price"
              name="entry_price"
              required
              step="0.00001"
              defaultValue={trade.entry_price}
              className="field"
            />
          </Field>

          {status === "entered" && (
            <Field label="Final Close" htmlFor="exit_price" optional>
              <input
                type="number"
                id="exit_price"
                name="exit_price"
                step="0.00001"
                defaultValue={trade.exit_price ?? ""}
                className="field"
              />
            </Field>
          )}

          <div>
            <label htmlFor="lot_size" className="spec-label mb-2 block">
              Size
            </label>
            <input
              type="number"
              id="lot_size"
              name="lot_size"
              step="0.01"
              min="0.01"
              value={lotSize}
              onChange={(e) => setLotSize(e.target.value)}
              placeholder="1.0"
              className="field"
            />
            <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto">
              {LOT_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setLotSize(p)}
                  data-active={lotSize === p}
                  className="chip shrink-0 active:scale-[0.97]"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-3">
          <Field label="Stop Loss" htmlFor="stop_loss_price" optional>
            <input
              type="number"
              id="stop_loss_price"
              name="stop_loss_price"
              step="0.00001"
              defaultValue={trade.stop_loss_price ?? ""}
              className="field"
            />
          </Field>

          <Field label="Take Profit" htmlFor="take_profit_price" optional>
            <input
              type="number"
              id="take_profit_price"
              name="take_profit_price"
              step="0.00001"
              defaultValue={trade.take_profit_price ?? ""}
              className="field"
            />
          </Field>

          <Field label="Risk %" htmlFor="risk_percent" optional>
            <input
              type="number"
              id="risk_percent"
              name="risk_percent"
              step="0.1"
              defaultValue={trade.risk_percent ?? ""}
              className="field"
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4 @2xl:grid-cols-4">
          <Field label="Timeframe" htmlFor="timeframe">
            <select
              id="timeframe"
              name="timeframe"
              defaultValue={trade.timeframe ?? ""}
              className="field field-select"
            >
              <option value="">—</option>
              {timeframeOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Session" htmlFor="session">
            <select
              id="session"
              name="session"
              defaultValue={trade.session ?? ""}
              className="field field-select"
            >
              <option value="">—</option>
              {sessionOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Setup" htmlFor="setup_type">
            <select
              id="setup_type"
              name="setup_type"
              defaultValue={trade.setup_type ?? ""}
              className="field field-select"
            >
              <option value="">—</option>
              {setupOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Emotion" htmlFor="emotional_state">
            <select
              id="emotional_state"
              name="emotional_state"
              defaultValue={trade.emotional_state ?? ""}
              className="field field-select"
            >
              <option value="">—</option>
              {EMOTIONS.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="TradingView Chart Image" htmlFor="chart_url" optional>
          <input
            type="url"
            id="chart_url"
            name="chart_url"
            defaultValue={trade.chart_url ?? ""}
            placeholder="https://www.tradingview.com/x/..."
            className="field sm:text-sm"
          />
          <p className="mt-2 text-xs leading-relaxed text-dim">
            Paste the chart <span className="text-ink">image link</span>, not
            the live chart link. In TradingView, use “Share” → “Snapshot”
            (looks like tradingview.com/x/…) so the chart renders as a picture.
          </p>
        </Field>

        <Field label="Tags" htmlFor="tags">
          <input
            type="text"
            id="tags"
            name="tags"
            defaultValue={trade.tags ?? ""}
            placeholder="Support Bounce, NY Session"
            className="field sm:text-sm"
          />
        </Field>

        <Field label="Notes" htmlFor="notes">
          <textarea
            id="notes"
            name="notes"
            rows={3}
            defaultValue={trade.notes ?? ""}
            placeholder="Trade setup, market conditions, reasons for entry..."
            className="field h-auto resize-none py-3 font-sans leading-relaxed sm:text-sm"
          />
        </Field>

        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            id="followed_plan"
            name="followed_plan"
            defaultChecked={!!trade.followed_plan}
            className="peer sr-only"
          />
          <span
            className="flex h-5 w-5 items-center justify-center border border-hair-strong text-ink peer-checked:before:content-['✓']"
            aria-hidden
          />
          <span className="spec-label-strong">Followed trading plan</span>
        </label>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={!canSave}
            className="btn btn-primary min-h-12 w-full sm:w-auto sm:px-8 disabled:opacity-40"
          >
            Update Trade
          </button>
          <button
            type="button"
            onClick={() => router.push(`/history/${trade.id}`)}
            className="btn min-h-12 w-full sm:w-auto sm:px-8"
          >
            Cancel Edit
          </button>
        </div>
      </div>
    </form>
  );
}
