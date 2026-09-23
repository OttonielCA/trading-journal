"use client";

import { addTrade } from "@/app/actions";
import { useRef, useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { fromLocalDatetimeInput, toLocalDatetimeInput } from "@/lib/dates";
import { lotsForRiskMoney } from "@/lib/calc";
import {
  BUILT_IN_SYMBOLS,
  convertToAccount,
  guessMarket,
  instrumentSpec,
  isKnownInstrument,
  quoteCurrency,
  resolveSymbolAlias,
  suggestCanonicalSymbol,
  symbolCandidates,
  UNTRACKED_SYMBOL_MESSAGE,
} from "@/lib/instruments";
import {
  EMOTIONS,
  MARKETS,
  SESSIONS,
  SETUPS,
  TIMEFRAMES,
  type FormOptions,
} from "@/lib/options";
import type { ProfileDefaults } from "@/lib/profile";
import type { TradePrefill } from "@/lib/personalization";
import { usePersonalization } from "@/components/TradePersonalization";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useIsMobile } from "@/hooks/use-mobile";

interface TradeFormProps {
  /** Recent symbols for the datalist (merged with profile/history options). */
  recentSymbols?: string[];
  /** "inline" = home card with a context drawer; "all" = every field shown. */
  layout?: "inline" | "all";
  /** Unique form id so the inline form and quick-log drawer can coexist. */
  formId?: string;
  /** Called after a successful save (used to close the quick-log drawer). */
  onSaved?: () => void;
  /** Viewer's IANA timezone (from the server) for display formatting. */
  timeZone?: string;
  /** Profile-derived defaults, applied only when localStorage has nothing. */
  defaults?: ProfileDefaults | null;
  /** Profile-derived option lists (symbols, setups, timeframes, sessions). */
  formOptions?: FormOptions | null;
  /** Values copied from an existing trade ("Log again"). */
  prefill?: TradePrefill | null;
}

interface RememberedValues {
  symbol: string;
  risk_percent: string;
  timeframe: string;
  session: string;
  setup_type: string;
  emotional_state: string;
  lot_size: string;
}

const DEFAULT_VALUES: RememberedValues = {
  symbol: "",
  risk_percent: "",
  timeframe: "",
  session: "",
  setup_type: "",
  emotional_state: "",
  lot_size: "1.0",
};

/** Full form state captured before "Clear" so the toast can undo it. */
interface FormSnapshot {
  symbol: string;
  direction: "long" | "short";
  entryPrice: string;
  exitPrice: string;
  lotSize: string;
  entryTime: string;
  exitTime: string;
  showExitTime: boolean;
  followedPlan: boolean;
  planned: boolean;
  riskPercent: string;
  riskAmount: string;
  sizeMode: "percent" | "amount";
  sizeAuto: boolean;
  timeframe: string;
  session: string;
  setupType: string;
  emotionalState: string;
  stopLossPrice: string;
  takeProfitPrice: string;
  targetRr: string;
  chartUrl: string;
  tags: string;
  notes: string;
}

const RISK_PERCENT_PRESETS = [0.25, 0.5, 1, 2];

/** Money for the risk preview, suffixed with the profile's currency code. */
function formatMoney(value: number, currency: string | null): string {
  const amount = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
  return currency ? `${amount} ${currency}` : amount;
}

export default function TradeForm({
  recentSymbols = [],
  layout = "inline",
  formId = "log",
  onSaved,
  timeZone,
  defaults: defaultsProp,
  formOptions: formOptionsProp,
  prefill,
}: TradeFormProps) {
  const showAll = layout === "all";
  const isMobile = useIsMobile();
  const personalization = usePersonalization();
  // Context supplies the profile defaults/options; explicit props still win.
  const defaults = defaultsProp ?? personalization?.defaults ?? null;
  const formOptions = formOptionsProp ?? personalization?.options ?? null;
  const formRef = useRef<HTMLFormElement>(null);
  const [symbol, setSymbol] = useState("");
  const [resolvedSymbol, setResolvedSymbol] = useState("");
  const [resolvedMarket, setResolvedMarket] = useState("");
  const [direction, setDirection] = useState<"long" | "short">("long");
  const [contextOpen, setContextOpen] = useState(false);
  const [lotSize, setLotSize] = useState("1.0");
  const [entryPrice, setEntryPrice] = useState("");
  const [riskPercent, setRiskPercent] = useState("");
  const [riskAmount, setRiskAmount] = useState("");
  const [sizeMode, setSizeMode] = useState<"percent" | "amount">("percent");
  const [sizeAuto, setSizeAuto] = useState(true);
  const [timeframe, setTimeframe] = useState("");
  const [session, setSession] = useState("");
  const [setupType, setSetupType] = useState("");
  const [emotionalState, setEmotionalState] = useState("");
  const [stopLossPrice, setStopLossPrice] = useState("");
  const [takeProfitPrice, setTakeProfitPrice] = useState("");
  const [targetRr, setTargetRr] = useState("");
  const [chartUrl, setChartUrl] = useState("");
  const [tags, setTags] = useState("");
  const [notes, setNotes] = useState("");
  const [followedPlan, setFollowedPlan] = useState(true);
  const [planned, setPlanned] = useState(false);
  const [entryTime, setEntryTime] = useState("");
  const [exitTime, setExitTime] = useState("");
  const [showExitTime, setShowExitTime] = useState(false);
  const [todayStamp, setTodayStamp] = useState<string | null>(null);

  const uid = formId;
  const symbolsListId = `${uid}-recent-symbols`;

  const hiddenSymbols = useMemo(
    () => new Set(personalization?.hiddenSymbols ?? []),
    [personalization?.hiddenSymbols]
  );

  // Profile-derived lists lead, with the standard presets as fallback.
  const timeframeOptions = formOptions?.timeframes ?? TIMEFRAMES;
  const sessionOptions = formOptions?.sessions ?? SESSIONS;
  const setupOptions = formOptions?.setups ?? SETUPS;
  // History symbols arrive separately, so hidden ones must be filtered here too
  // — otherwise removing a chip in Settings leaves it in the quick list.
  const symbolSuggestions = useMemo(
    () =>
      Array.from(
        new Set([...(formOptions?.symbols ?? []), ...recentSymbols])
      ).filter((sym) => !hiddenSymbols.has(sym)),
    [formOptions?.symbols, recentSymbols, hiddenSymbols]
  );
  const symbolAliases = useMemo(
    () => personalization?.symbolAliases ?? {},
    [personalization?.symbolAliases]
  );
  // Only an instrument the server already knows (built-in, saved spec, alias)
  // can auto-resolve; a bare user-saved ticker still needs a market.
  const isServerKnown = (candidate: string) =>
    isKnownInstrument(candidate, {
      symbolSpecs: personalization?.symbolSpecs,
      aliases: symbolAliases,
    });
  // Prefix matches for the current input, the trader's own symbols first.
  const candidates = useMemo(
    () =>
      symbol.trim()
        ? symbolCandidates(symbol, symbolSuggestions, BUILT_IN_SYMBOLS)
        : [],
    [symbol, symbolSuggestions]
  );

  const balance = personalization?.accountBalance ?? null;
  const baseCurrency = personalization?.baseCurrency ?? null;
  const rates = personalization?.rates;
  const markets = personalization?.markets ?? [];
  const aliasMatch = resolveSymbolAlias(symbol, symbolAliases);
  const knownSymbol = isKnownInstrument(symbol, {
    symbolSpecs: personalization?.symbolSpecs,
    aliases: symbolAliases,
  });
  // An abbreviation of the trader's own symbols ("EU" → their top EUR pair, or
  // "XAU" → "XAUUSD") resolves itself; a genuinely unknown stem asks for a market.
  // Two characters minimum so a lone first keystroke never commits a symbol.
  const hasSymbolStem = symbol.trim().length >= 2;
  const suggestedSymbol =
    hasSymbolStem && !aliasMatch && !knownSymbol
      ? suggestCanonicalSymbol(
          symbol,
          symbolSuggestions,
          BUILT_IN_SYMBOLS,
          isServerKnown
        )
      : null;
  const effectiveSymbol = aliasMatch?.symbol ?? suggestedSymbol ?? symbol;
  const effectiveMarket = aliasMatch?.market ?? markets[0] ?? null;
  const needsMarket =
    hasSymbolStem && !aliasMatch && !knownSymbol && !suggestedSymbol;
  const disambiguationReady =
    resolvedSymbol.trim().length > 0 && resolvedMarket.length > 0;
  const canSave = !needsMarket || disambiguationReady;
  const entryNum = Number(entryPrice);
  const stopNum = Number(stopLossPrice);
  const tpNum = Number(takeProfitPrice);
  const riskNum = Number(riskPercent);
  const amountNum = Number(riskAmount);
  // Resolve against the alias's market (or the trader's first) so a known-market
  // symbol is never sized as an FX pair. Per-symbol overrides always win inside.
  const spec = instrumentSpec(
    effectiveSymbol,
    effectiveMarket,
    personalization?.symbolSpecs
  );
  // An unrecognized symbol in an unknown market still resolves to the FX
  // fallback; flag it so the user can set a real contract size in Settings.
  const estimatedSpec =
    effectiveSymbol.trim().length > 0 &&
    spec.contractSize === 100000 &&
    !/^[A-Z]{6}$/.test(effectiveSymbol.trim().toUpperCase());
  const lotsNum = Number(lotSize);

  // Money at risk from the active basis: a % of balance, or a fixed amount.
  const riskMoney =
    sizeMode === "percent"
      ? balance != null && balance > 0 && riskNum > 0
        ? balance * (riskNum / 100)
        : null
      : amountNum > 0
        ? amountNum
        : null;

  const computedLots =
    riskMoney != null && entryNum > 0 && stopNum > 0 && symbol.trim()
      ? lotsForRiskMoney({
          symbol,
          direction,
          entry_price: entryNum,
          stop_loss_price: stopNum,
          riskMoney,
          accountCurrency: baseCurrency,
          rates,
          spec,
        })
      : null;

  // Live money outcomes at the stop and target, from the current lot size. The
  // formula yields the instrument's quote currency; convert to the account's
  // before showing, so a non-account-quoted pair isn't mislabelled.
  const toAccount = (value: number) =>
    convertToAccount(value, quoteCurrency(symbol), baseCurrency, rates);
  const stopDistance = Math.abs(entryNum - stopNum);
  const targetDistance = Math.abs(tpNum - entryNum);
  const lossAtSl =
    lotsNum > 0 && stopDistance > 0 && entryNum > 0 && stopNum > 0
      ? toAccount(stopDistance * lotsNum * spec.contractSize)
      : null;
  const gainAtTp =
    lotsNum > 0 && targetDistance > 0 && entryNum > 0 && tpNum > 0
      ? toAccount(targetDistance * lotsNum * spec.contractSize)
      : null;
  const rrAtTp =
    lossAtSl != null && gainAtTp != null && lossAtSl > 0
      ? gainAtTp / lossAtSl
      : null;
  const pctOfAccount = (amount: number | null) =>
    amount != null && balance != null && balance > 0
      ? `${((amount / balance) * 100).toFixed(2)}%`
      : null;

  // In amount mode the stored risk % is derived from the amount and balance.
  const effectiveRiskPercent =
    sizeMode === "percent"
      ? riskPercent
      : balance != null && balance > 0 && amountNum > 0
        ? String(Number(((amountNum / balance) * 100).toFixed(2)))
        : "";

  useEffect(() => {
    let values: Partial<RememberedValues> = {};
    // A "Log again" prefill is authoritative; don't pull stale localStorage.
    if (!prefill && typeof window !== "undefined") {
      const stored = localStorage.getItem("tradeFormLastValues");
      if (stored) {
        try {
          values = JSON.parse(stored) as RememberedValues;
        } catch {
          // Ignore parse errors
        }
      }
    }
    // Prefill > saved last-used > profile defaults.
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage restore must happen after hydration */
    const rememberedSymbol = prefill?.symbol ?? values.symbol ?? "";
    setSymbol(
      hiddenSymbols.has(rememberedSymbol.toUpperCase()) ? "" : rememberedSymbol
    );
    setResolvedSymbol("");
    setResolvedMarket("");
    setDirection(prefill?.direction ?? "long");
    setRiskPercent(
      values.risk_percent ||
        (defaults?.riskPercent != null ? String(defaults.riskPercent) : "")
    );
    setTimeframe(prefill?.timeframe ?? values.timeframe ?? defaults?.timeframe ?? "");
    setSession(prefill?.session ?? values.session ?? defaults?.session ?? "");
    setSetupType(prefill?.setup_type ?? values.setup_type ?? defaults?.setup ?? "");
    setEmotionalState(values.emotional_state || "");
    setLotSize(values.lot_size || "1.0");
    setTags(prefill?.tags ?? "");
    setNotes(prefill?.notes ?? "");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [defaults, prefill, hiddenSymbols]);

  useEffect(() => {
    // Default the timestamps to the browser's local "now". Computed in an
    // effect (not during render) so SSR, which runs in the server's zone,
    // can't produce a hydration mismatch. Only fills empty fields so a user's
    // typed value is never clobbered.
    const nowUnix = Math.floor(Date.now() / 1000);
    const nowInput = toLocalDatetimeInput(nowUnix);
    /* eslint-disable react-hooks/set-state-in-effect -- browser-local defaults must be set after hydration */
    setEntryTime((prev) => prev || nowInput);
    setExitTime((prev) => prev || nowInput);
    setTodayStamp(
      toLocalDatetimeInput(nowUnix, timeZone).slice(0, 10).replace(/-/g, ".")
    );
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [timeZone]);

  useEffect(() => {
    // Auto-fill Size from the risk basis until the user edits it by hand.
    if (!sizeAuto || computedLots == null) return;
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- size derived from entry/stop/risk */
    setLotSize(String(computedLots));
  }, [computedLots, sizeAuto]);

  useEffect(() => {
    // Manual size: keep the risk basis correlated to the lots actually traded,
    // so a hand-edited size never leaves a stale risk on the form. `lossAtSl`
    // is stop distance × lots × contract size in the account currency.
    if (sizeAuto || lossAtSl == null) return;
    if (sizeMode === "amount") {
      /* eslint-disable-next-line react-hooks/set-state-in-effect -- risk derived from manual lot size */
      setRiskAmount(lossAtSl.toFixed(2));
    } else if (balance != null && balance > 0) {
      setRiskPercent(((lossAtSl / balance) * 100).toFixed(2));
    }
  }, [lossAtSl, sizeAuto, sizeMode, balance]);

  useEffect(() => {
    // A previously saved abbreviation defaults to its real symbol, including
    // on mount (a remembered "XAU" becomes "XAUUSD") and right after the alias
    // is persisted and the profile context refreshes.
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- saved alias collapses to its canonical symbol */
    setSymbol((prev) => {
      const canonical = resolveSymbolAlias(prev, symbolAliases)?.symbol;
      return canonical && canonical !== prev ? canonical : prev;
    });
  }, [symbolAliases]);

  /** Uppercases as typed; a new ticker invalidates any pending mapping. */
  function setSymbolInput(value: string) {
    setSymbol(value.toUpperCase());
    setResolvedSymbol("");
    setResolvedMarket("");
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

  /**
   * The real symbol an input expands to: a saved alias, an already-known
   * instrument (unchanged), or a unique abbreviation of a known symbol
   * (`XAU` → `XAUUSD`). Falls back to the input itself when ambiguous/unknown.
   */
  function canonicalSymbol(value: string): string {
    const input = value.toUpperCase();
    if (input.trim().length < 2) return input;
    const alias = resolveSymbolAlias(input, symbolAliases);
    if (alias) return alias.symbol;
    if (
      isKnownInstrument(input, {
        symbolSpecs: personalization?.symbolSpecs,
        aliases: symbolAliases,
      })
    ) {
      return input;
    }
    return (
      suggestCanonicalSymbol(
        input,
        symbolSuggestions,
        BUILT_IN_SYMBOLS,
        isServerKnown
      ) ?? input
    );
  }

  /**
   * On blur, a saved alias or unique abbreviation is expanded in place to the
   * real symbol, so the user never re-enters the market.
   */
  function commitSymbol() {
    const canonical = canonicalSymbol(symbol);
    if (canonical && canonical !== symbol) {
      setResolvedSymbol("");
      setResolvedMarket("");
      setSymbol(canonical);
    }
  }

  /** A deliberate pick (chip / prefill) resolves the alias immediately. */
  function chooseSymbol(value: string) {
    setResolvedSymbol("");
    setResolvedMarket("");
    setSymbol(canonicalSymbol(value));
  }

  async function handleSubmit(formData: FormData) {
    // Expand a saved alias / unique abbreviation before the server sees it, so
    // "XAU" is stored as "XAUUSD" even if the field never blurred.
    const rawSymbol = (formData.get("symbol") as string) || symbol;
    const canonical = canonicalSymbol(rawSymbol);
    if (canonical && canonical !== rawSymbol) formData.set("symbol", canonical);

    if (needsMarket && !disambiguationReady) {
      toast.error(UNTRACKED_SYMBOL_MESSAGE);
      return;
    }

    const loggedSymbol = canonical;

    // Convert the local wall-clock fields to absolute Unix seconds here, where
    // the browser's timezone is known, so the server never has to guess.
    const nowUnix = Math.floor(Date.now() / 1000);
    const entryUnix = fromLocalDatetimeInput(entryTime) ?? nowUnix;
    formData.set("entry_time", String(entryUnix));
    if (showExitTime) {
      const exitUnix = fromLocalDatetimeInput(exitTime);
      if (exitUnix != null) formData.set("exit_time", String(exitUnix));
    }

    const result = await addTrade(formData);
    if (!result.ok) {
      toast.error(result.error ?? "Couldn't save trade");
      return;
    }

    const rememberedValues: RememberedValues = {
      symbol: loggedSymbol,
      risk_percent: riskPercent,
      timeframe,
      session,
      setup_type: setupType,
      emotional_state: emotionalState,
      lot_size: lotSize,
    };

    if (typeof window !== "undefined") {
      localStorage.setItem("tradeFormLastValues", JSON.stringify(rememberedValues));
    }

    formRef.current?.reset();
    setDirection("long");
    setContextOpen(false);
    setResolvedSymbol("");
    setResolvedMarket("");
    setPlanned(false);
    setEntryPrice("");
    setRiskAmount("");
    setSizeMode("percent");
    setSizeAuto(true);
    setStopLossPrice("");
    setTakeProfitPrice("");
    setTargetRr("");
    setChartUrl("");
    setTags("");
    setNotes("");
    const resetInput = toLocalDatetimeInput(Math.floor(Date.now() / 1000));
    setEntryTime(resetInput);
    setExitTime(resetInput);
    setShowExitTime(false);
    toast.success(planned ? "Plan logged" : "Trade logged", {
      description: loggedSymbol.toUpperCase(),
    });
    onSaved?.();
  }

  function readFormField(name: string): string {
    return (
      formRef.current?.querySelector<HTMLInputElement>(`[name="${name}"]`)
        ?.value ?? ""
    );
  }

  function writeFormField(name: string, value: string) {
    const field = formRef.current?.querySelector<HTMLInputElement>(
      `[name="${name}"]`
    );
    if (field) field.value = value;
  }

  function restoreSnapshot(snapshot: FormSnapshot) {
    setSymbol(snapshot.symbol);
    setResolvedSymbol("");
    setResolvedMarket("");
    setDirection(snapshot.direction);
    setLotSize(snapshot.lotSize);
    setRiskPercent(snapshot.riskPercent);
    setRiskAmount(snapshot.riskAmount);
    setSizeMode(snapshot.sizeMode);
    setSizeAuto(snapshot.sizeAuto);
    setTimeframe(snapshot.timeframe);
    setSession(snapshot.session);
    setSetupType(snapshot.setupType);
    setEmotionalState(snapshot.emotionalState);
    setStopLossPrice(snapshot.stopLossPrice);
    setTakeProfitPrice(snapshot.takeProfitPrice);
    setTargetRr(snapshot.targetRr);
    setChartUrl(snapshot.chartUrl);
    setTags(snapshot.tags);
    setNotes(snapshot.notes);
    setFollowedPlan(snapshot.followedPlan);
    setPlanned(snapshot.planned);
    setShowExitTime(snapshot.showExitTime);
    setEntryTime(snapshot.entryTime);
    setExitTime(snapshot.exitTime);
    setEntryPrice(snapshot.entryPrice);
    writeFormField("exit_price", snapshot.exitPrice);

    const remembered: RememberedValues = {
      symbol: snapshot.symbol,
      risk_percent: snapshot.riskPercent,
      timeframe: snapshot.timeframe,
      session: snapshot.session,
      setup_type: snapshot.setupType,
      emotional_state: snapshot.emotionalState,
      lot_size: snapshot.lotSize,
    };
    if (typeof window !== "undefined") {
      localStorage.setItem("tradeFormLastValues", JSON.stringify(remembered));
    }
    toast.success("Form restored");
  }

  function handleClearRemembered() {
    const snapshot: FormSnapshot = {
      symbol,
      direction,
      entryPrice,
      exitPrice: readFormField("exit_price"),
      lotSize,
      entryTime,
      exitTime,
      showExitTime,
      followedPlan,
      planned,
      riskPercent,
      riskAmount,
      sizeMode,
      sizeAuto,
      timeframe,
      session,
      setupType,
      emotionalState,
      stopLossPrice,
      takeProfitPrice,
      targetRr,
      chartUrl,
      tags,
      notes,
    };

    setSymbol(DEFAULT_VALUES.symbol);
    setResolvedSymbol("");
    setResolvedMarket("");
    setRiskPercent(DEFAULT_VALUES.risk_percent);
    setRiskAmount("");
    setSizeMode("percent");
    setSizeAuto(true);
    setTimeframe(DEFAULT_VALUES.timeframe);
    setSession(DEFAULT_VALUES.session);
    setSetupType(DEFAULT_VALUES.setup_type);
    setEmotionalState(DEFAULT_VALUES.emotional_state);
    setLotSize(DEFAULT_VALUES.lot_size);
    setEntryPrice("");
    setStopLossPrice("");
    setTakeProfitPrice("");
    setTargetRr("");
    setChartUrl("");
    setTags("");
    setNotes("");
    setDirection("long");
    setFollowedPlan(true);
    setPlanned(false);
    setShowExitTime(false);
    const resetInput = toLocalDatetimeInput(Math.floor(Date.now() / 1000));
    setEntryTime(resetInput);
    setExitTime(resetInput);
    formRef.current?.reset();
    if (typeof window !== "undefined") {
      localStorage.removeItem("tradeFormLastValues");
    }

    toast("Form cleared", {
      duration: 3000,
      action: {
        label: "Undo",
        onClick: () => restoreSnapshot(snapshot),
      },
    });
  }

  const activeContextCount = [
    timeframe,
    session,
    setupType,
    emotionalState,
    showExitTime ? "exit_time" : "",
    chartUrl,
    tags,
    notes,
  ].filter(Boolean).length;

  const disambiguationFields = (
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
      <div className="mt-3 grid grid-cols-1 gap-3 @xl:grid-cols-2">
        <div>
          <label
            htmlFor={`${uid}-resolved_symbol`}
            className="spec-label mb-2 block"
          >
            Full symbol
          </label>
          <input
            id={`${uid}-resolved_symbol`}
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            value={resolvedSymbol}
            onChange={(e) => applyFullSymbol(e.target.value)}
            placeholder={candidates[0] ?? "XAUUSD"}
            className="field font-medium tracking-wide"
          />
        </div>
        <div>
          <label
            htmlFor={`${uid}-resolved_market`}
            className="spec-label mb-2 block"
          >
            Market
          </label>
          <select
            id={`${uid}-resolved_market`}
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
        </div>
      </div>
    </div>
  );

  const contextFields = (
    <>
      <div>
        <label htmlFor={`${uid}-lot_size_ctx`} className="spec-label mb-2 block">
          Size <span className="text-dim">/ lots</span>
        </label>
        <input
          id={`${uid}-lot_size_ctx`}
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          value={lotSize}
          onChange={(e) => {
            setLotSize(e.target.value);
            setSizeAuto(false);
          }}
          placeholder="1.0"
          className="field"
        />
        <p className="mt-2 text-[11px] leading-relaxed text-dim">
          {sizeAuto && computedLots != null
            ? "Auto-calculated from your risk"
            : !sizeAuto && lossAtSl != null
              ? "Manual — risk follows size"
              : "Manual"}
        </p>
        {estimatedSpec && symbol.trim() && (
          <p className="mt-1 text-[11px] leading-relaxed text-dim">
            Contract size estimated for an unknown symbol — set it in Settings
            for accurate sizing.
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${uid}-target_rr`} className="spec-label mb-2 block">
          Target R:R <span className="text-dim">/ optional</span>
        </label>
        <input
          id={`${uid}-target_rr`}
          type="number"
          inputMode="decimal"
          min="0"
          step="0.1"
          value={targetRr}
          onChange={(e) => setTargetRr(e.target.value)}
          placeholder="2.0"
          className="field max-w-32"
        />
      </div>

      {!planned && (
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
            <div>
              <label htmlFor={`${uid}-exit_time`} className="spec-label mb-2 block">
                Close Time <span className="text-dim">/ local</span>
              </label>
              <input
                type="datetime-local"
                id={`${uid}-exit_time`}
                value={exitTime}
                onChange={(e) => setExitTime(e.target.value)}
                className="field"
              />
            </div>
          )}
        </>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${uid}-timeframe`} className="spec-label mb-2 block">
            Timeframe
          </label>
          <select
            id={`${uid}-timeframe`}
            form={formId}
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            className="field field-select"
          >
            <option value="">—</option>
            {timeframeOptions.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-session`} className="spec-label mb-2 block">
            Session
          </label>
          <select
            id={`${uid}-session`}
            form={formId}
            value={session}
            onChange={(e) => setSession(e.target.value)}
            className="field field-select"
          >
            <option value="">—</option>
            {sessionOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-setup_type`} className="spec-label mb-2 block">
            Setup
          </label>
          <select
            id={`${uid}-setup_type`}
            form={formId}
            value={setupType}
            onChange={(e) => setSetupType(e.target.value)}
            className="field field-select"
          >
            <option value="">—</option>
            {setupOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor={`${uid}-emotional_state`}
            className="spec-label mb-2 block"
          >
            Emotion
          </label>
          <select
            id={`${uid}-emotional_state`}
            form={formId}
            value={emotionalState}
            onChange={(e) => setEmotionalState(e.target.value)}
            className="field field-select"
          >
            <option value="">—</option>
            {EMOTIONS.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor={`${uid}-chart_url`} className="spec-label mb-2 block">
          TradingView Chart Image <span className="text-dim">/ opt</span>
        </label>
        <input
          type="url"
          id={`${uid}-chart_url`}
          name="chart_url"
          form={formId}
          inputMode="url"
          value={chartUrl}
          onChange={(e) => setChartUrl(e.target.value)}
          placeholder="https://www.tradingview.com/x/..."
          className="field sm:text-sm"
        />
        <p className="mt-2 text-xs leading-relaxed text-dim">
          Paste the chart <span className="text-ink">image link</span>, not the
          live chart link. In TradingView, use “Share” → “Snapshot” (looks like
          tradingview.com/x/…) so the chart renders as a picture.
        </p>
      </div>

      <div>
        <label htmlFor={`${uid}-tags`} className="spec-label mb-2 block">
          Tags <span className="text-dim">/ comma-separated</span>
        </label>
        <input
          type="text"
          id={`${uid}-tags`}
          name="tags"
          form={formId}
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="Support Bounce, NY Session"
          className="field sm:text-sm"
        />
      </div>

      <div>
        <label htmlFor={`${uid}-notes`} className="spec-label mb-2 block">
          Notes
        </label>
        <textarea
          id={`${uid}-notes`}
          name="notes"
          form={formId}
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Setup, market conditions, reasons for entry..."
          className="field h-auto resize-none py-3 font-sans leading-relaxed sm:text-sm"
        />
      </div>

      <button
        type="button"
        onClick={() => {
          if (!planned) setShowExitTime(false);
          setPlanned((v) => !v);
        }}
        data-active={planned}
        className="flex w-full items-center gap-3 border border-hair px-3 py-3 text-left transition-colors data-[active=true]:border-ink data-[active=true]:bg-ink/5"
      >
        <span
          className="flex h-5 w-5 items-center justify-center border border-hair-strong text-ink"
          aria-hidden
        >
          {planned ? "✓" : ""}
        </span>
        <span className="spec-label-strong">Waiting for entry</span>
        {planned && <span className="stamp ml-auto text-dim">Plan</span>}
      </button>

      <button
        type="button"
        onClick={() => setFollowedPlan((v) => !v)}
        className="flex w-full items-center gap-3 border border-hair px-3 py-3 text-left transition-colors"
      >
        <span
          className="flex h-5 w-5 items-center justify-center border border-hair-strong text-ink"
          aria-hidden
        >
          {followedPlan ? "✓" : ""}
        </span>
        <span className="spec-label-strong">Followed trading plan</span>
      </button>
    </>
  );

  return (
    <>
      <form
        ref={formRef}
        action={handleSubmit}
        id={formId}
        className={
          showAll
            ? "@container"
            : "reg-marks @container scroll-mt-24 border border-hair bg-panel p-5 sm:p-6"
        }
      >
        {!showAll && (
          <div className="mb-5 flex items-center justify-between border-b border-hair pb-3">
            <span className="spec-label-strong">New Entry</span>
            <span className="spec-label">{todayStamp ?? ""}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-symbol`} className="spec-label mb-2 block">
              Symbol
            </label>
            <input
              type="text"
              id={`${uid}-symbol`}
              name="symbol"
              required
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              list={symbolsListId}
              value={symbol}
              onChange={(e) => setSymbolInput(e.target.value)}
              onBlur={commitSymbol}
              placeholder="AAPL"
              className="field font-medium tracking-wide"
            />
            <datalist id={symbolsListId}>
              {symbolSuggestions.map((sym) => (
                <option key={sym} value={sym} />
              ))}
            </datalist>
            {symbolSuggestions.length > 0 && (
              <div className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto">
                {symbolSuggestions.slice(0, 8).map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => chooseSymbol(sym)}
                    data-active={symbol === sym}
                    className="chip shrink-0"
                  >
                    {sym}
                  </button>
                ))}
              </div>
            )}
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
          </div>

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

        {needsMarket && <div className="mt-4">{disambiguationFields}</div>}

        <div className="mt-4 grid grid-cols-2 gap-4 @4xl:grid-cols-3">
          <div>
            <label
              htmlFor={`${uid}-entry_price`}
              className="spec-label mb-2 block"
            >
              Entry
            </label>
            <input
              type="number"
              id={`${uid}-entry_price`}
              name="entry_price"
              required
              inputMode="decimal"
              step="0.00001"
              value={entryPrice}
              onChange={(e) => setEntryPrice(e.target.value)}
              placeholder="2650.00"
              className="field"
            />
          </div>

          {!planned && (
            <div>
              <label
                htmlFor={`${uid}-exit_price`}
                className="spec-label mb-2 block"
              >
                Final Close <span className="text-dim">/ opt</span>
              </label>
              <input
                type="number"
                id={`${uid}-exit_price`}
                name="exit_price"
                inputMode="decimal"
                step="0.00001"
                placeholder="—"
                className="field"
              />
            </div>
          )}

          <div>
            <label
              htmlFor={`${uid}-stop_loss_price`}
              className="spec-label mb-2 block"
            >
              Stop Loss
            </label>
            <input
              type="number"
              id={`${uid}-stop_loss_price`}
              name="stop_loss_price"
              inputMode="decimal"
              step="0.00001"
              value={stopLossPrice}
              onChange={(e) => setStopLossPrice(e.target.value)}
              placeholder="—"
              className="field"
            />
            {lossAtSl != null && (
              <p className="mt-2 text-[11px] leading-relaxed text-dim">
                ≈ {formatMoney(lossAtSl, baseCurrency)} at risk
                {pctOfAccount(lossAtSl) ? ` · ${pctOfAccount(lossAtSl)}` : ""}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${uid}-take_profit_price`}
              className="spec-label mb-2 block"
            >
              Take Profit
            </label>
            <input
              type="number"
              id={`${uid}-take_profit_price`}
              name="take_profit_price"
              inputMode="decimal"
              step="0.00001"
              value={takeProfitPrice}
              onChange={(e) => setTakeProfitPrice(e.target.value)}
              placeholder="—"
              className="field"
            />
            {gainAtTp != null && (
              <p className="mt-2 text-[11px] leading-relaxed text-dim">
                ≈ {formatMoney(gainAtTp, baseCurrency)} reward
                {rrAtTp != null ? ` · ${rrAtTp.toFixed(2)}R` : ""}
                {pctOfAccount(gainAtTp) ? ` · ${pctOfAccount(gainAtTp)}` : ""}
              </p>
            )}
          </div>

          <div className="col-span-2 @4xl:col-span-1">
            <div className="mb-2 flex items-center justify-between gap-2">
              <label htmlFor={`${uid}-risk`} className="spec-label block">
                Risk
              </label>
              <div className="flex border border-hair">
                <button
                  type="button"
                  onClick={() => {
                    setSizeMode("percent");
                    setSizeAuto(true);
                  }}
                  data-active={sizeMode === "percent"}
                  className="px-2 py-1 font-data text-[10px] uppercase tracking-[0.14em] text-dim transition-colors data-[active=true]:bg-ink data-[active=true]:font-semibold data-[active=true]:text-page"
                >
                  %
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSizeMode("amount");
                    setSizeAuto(true);
                  }}
                  data-active={sizeMode === "amount"}
                  className="border-l border-hair px-2 py-1 font-data text-[10px] uppercase tracking-[0.14em] text-dim transition-colors data-[active=true]:bg-ink data-[active=true]:font-semibold data-[active=true]:text-page"
                >
                  {baseCurrency ?? "Amount"}
                </button>
              </div>
            </div>
            <input
              id={`${uid}-risk`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={sizeMode === "percent" ? riskPercent : riskAmount}
              onChange={(e) => {
                if (sizeMode === "percent") setRiskPercent(e.target.value);
                else setRiskAmount(e.target.value);
                setSizeAuto(true);
              }}
              placeholder={sizeMode === "percent" ? "1.0" : "0.00"}
              className="field"
            />
            {sizeMode === "percent" && (
              <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto">
                {RISK_PERCENT_PRESETS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => {
                      setRiskPercent(String(pct));
                      setSizeAuto(true);
                    }}
                    data-active={Number(riskPercent) === pct}
                    className="chip shrink-0"
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            )}
            <p className="mt-2 text-[11px] leading-relaxed text-dim">
              {sizeMode === "percent"
                ? riskMoney != null
                  ? `≈ ${formatMoney(riskMoney, baseCurrency)}`
                  : "Enter a balance and % to size"
                : effectiveRiskPercent
                  ? `≈ ${effectiveRiskPercent}%`
                  : "Enter an amount to size"}
            </p>
          </div>

          <div className="col-span-2 @4xl:col-span-3">
            <label
              htmlFor={`${uid}-entry_time`}
              className="spec-label mb-2 block"
            >
              Entry Time <span className="text-dim">/ local</span>
            </label>
            <input
              type="datetime-local"
              id={`${uid}-entry_time`}
              value={entryTime}
              onChange={(e) => setEntryTime(e.target.value)}
              className="field"
            />
          </div>
        </div>

        {followedPlan && <input type="hidden" name="followed_plan" value="on" />}
        {planned && <input type="hidden" name="status" value="planned" />}

        {showAll && (
          <div className="mt-5 space-y-5 border-t border-hair pt-5">
            {contextFields}
          </div>
        )}

        {effectiveRiskPercent && (
          <input
            type="hidden"
            name="risk_percent"
            value={effectiveRiskPercent}
          />
        )}
        {timeframe && (
          <input type="hidden" name="timeframe" value={timeframe} />
        )}
        {session && <input type="hidden" name="session" value={session} />}
        {setupType && (
          <input type="hidden" name="setup_type" value={setupType} />
        )}
        {emotionalState && (
          <input
            type="hidden"
            name="emotional_state"
            value={emotionalState}
          />
        )}
        {lotSize && <input type="hidden" name="lot_size" value={lotSize} />}
        {targetRr && <input type="hidden" name="target_rr" value={targetRr} />}
        {chartUrl && (
          <input type="hidden" name="chart_url" value={chartUrl} />
        )}
        {tags && <input type="hidden" name="tags" value={tags} />}
        {notes && <input type="hidden" name="notes" value={notes} />}
        {resolvedSymbol && (
          <input type="hidden" name="resolved_symbol" value={resolvedSymbol} />
        )}
        {resolvedMarket && (
          <input type="hidden" name="resolved_market" value={resolvedMarket} />
        )}

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="submit"
            disabled={!canSave}
            className="btn btn-primary min-h-12 flex-1 sm:flex-none sm:px-8 disabled:opacity-40"
          >
            {planned ? "Save Plan" : "Save Trade"}
          </button>
          {!showAll && (
            <button
              type="button"
              onClick={() => setContextOpen(true)}
              data-active={activeContextCount > 0}
              className="btn min-h-12 flex-1 sm:flex-none"
              aria-haspopup="dialog"
              aria-label={
                activeContextCount > 0
                  ? `Add Context, ${activeContextCount} value${
                      activeContextCount === 1 ? "" : "s"
                    } set`
                  : "Add Context"
              }
            >
              Add Context
              {activeContextCount > 0 && (
                <span className="stamp bg-ink text-page">
                  +{activeContextCount}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleClearRemembered}
            className="btn min-h-12"
            title="Clear all values"
          >
            Clear
          </button>
        </div>
      </form>

      {!showAll &&
        (isMobile ? (
          <Drawer
            open={contextOpen}
            onOpenChange={setContextOpen}
            showSwipeHandle
          >
            <DrawerContent className="border-t border-hair bg-panel text-ink">
              <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
                <span className="spec-label-strong">Context</span>
                <DrawerTitle className="display-md mt-1 text-lg text-ink">
                  Trade Detail
                </DrawerTitle>
              </DrawerHeader>

              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
                {contextFields}
              </div>

              <DrawerFooter className="border-t border-hair px-5 py-4">
                <button
                  type="button"
                  onClick={() => setContextOpen(false)}
                  className="btn btn-primary min-h-12 w-full"
                >
                  Done
                </button>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        ) : (
          <Dialog open={contextOpen} onOpenChange={setContextOpen}>
            <DialogContent className="max-w-lg gap-0 border border-hair bg-panel p-0 sm:max-w-lg">
              <DialogHeader className="border-b border-hair px-5 py-4 text-left">
                <span className="spec-label-strong">Context</span>
                <DialogTitle className="display-md mt-1 text-lg text-ink">
                  Trade Detail
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Add extra context to this trade
                </DialogDescription>
              </DialogHeader>

              <div className="max-h-[65vh] space-y-5 overflow-y-auto px-5 py-5">
                {contextFields}
              </div>

              <div className="flex justify-end border-t border-hair px-5 py-4">
                <button
                  type="button"
                  onClick={() => setContextOpen(false)}
                  className="btn btn-primary min-h-11 w-full sm:w-auto sm:px-8"
                >
                  Done
                </button>
              </div>
            </DialogContent>
          </Dialog>
        ))}
    </>
  );
}
