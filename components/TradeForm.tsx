"use client";

import { addTrade } from "@/app/actions";
import { useRef, useState, useEffect } from "react";
import { toast } from "sonner";
import { fromLocalDatetimeInput, toLocalDatetimeInput } from "@/lib/dates";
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
  recentSymbols: string[];
  /** "inline" = home card with a context drawer; "all" = every field shown. */
  layout?: "inline" | "all";
  /** Unique form id so the inline form and quick-log drawer can coexist. */
  formId?: string;
  /** Called after a successful save (used to close the quick-log drawer). */
  onSaved?: () => void;
  /** Viewer's IANA timezone (from the server) for display formatting. */
  timeZone?: string;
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
  timeframe: string;
  session: string;
  setupType: string;
  emotionalState: string;
  stopLossPrice: string;
  takeProfitPrice: string;
  chartUrl: string;
  tags: string;
  notes: string;
}

const LOT_PRESETS = ["0.01", "0.1", "1.0", "5.0", "10"];
const TIMEFRAMES = ["M5", "M15", "M30", "H1", "H4", "D1"];
const SESSIONS = ["Asian", "London", "New York", "Overlap"];
const SETUPS = ["Breakout", "Pullback", "Reversal", "Continuation", "Range"];
const EMOTIONS = ["Calm", "Confident", "Anxious", "Fearful", "FOMO", "Revenge"];

export default function TradeForm({
  recentSymbols,
  layout = "inline",
  formId = "log",
  onSaved,
  timeZone,
}: TradeFormProps) {
  const showAll = layout === "all";
  const isMobile = useIsMobile();
  const formRef = useRef<HTMLFormElement>(null);
  const [symbol, setSymbol] = useState("");
  const [direction, setDirection] = useState<"long" | "short">("long");
  const [contextOpen, setContextOpen] = useState(false);
  const [lotSize, setLotSize] = useState("1.0");
  const [riskPercent, setRiskPercent] = useState("");
  const [timeframe, setTimeframe] = useState("");
  const [session, setSession] = useState("");
  const [setupType, setSetupType] = useState("");
  const [emotionalState, setEmotionalState] = useState("");
  const [stopLossPrice, setStopLossPrice] = useState("");
  const [takeProfitPrice, setTakeProfitPrice] = useState("");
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

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("tradeFormLastValues");
      if (stored) {
        try {
          const values: RememberedValues = JSON.parse(stored);
          // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage restore must happen after hydration
          setSymbol(values.symbol || "");
          setRiskPercent(values.risk_percent || "");
          setTimeframe(values.timeframe || "");
          setSession(values.session || "");
          setSetupType(values.setup_type || "");
          setEmotionalState(values.emotional_state || "");
          setLotSize(values.lot_size || "1.0");
        } catch {
          // Ignore parse errors
        }
      }
    }
  }, []);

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

  async function handleSubmit(formData: FormData) {
    const loggedSymbol = (formData.get("symbol") as string) || symbol;

    // Convert the local wall-clock fields to absolute Unix seconds here, where
    // the browser's timezone is known, so the server never has to guess.
    const nowUnix = Math.floor(Date.now() / 1000);
    const entryUnix = fromLocalDatetimeInput(entryTime) ?? nowUnix;
    formData.set("entry_time", String(entryUnix));
    if (showExitTime) {
      const exitUnix = fromLocalDatetimeInput(exitTime);
      if (exitUnix != null) formData.set("exit_time", String(exitUnix));
    }

    await addTrade(formData);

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
    setPlanned(false);
    setStopLossPrice("");
    setTakeProfitPrice("");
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
    setDirection(snapshot.direction);
    setLotSize(snapshot.lotSize);
    setRiskPercent(snapshot.riskPercent);
    setTimeframe(snapshot.timeframe);
    setSession(snapshot.session);
    setSetupType(snapshot.setupType);
    setEmotionalState(snapshot.emotionalState);
    setStopLossPrice(snapshot.stopLossPrice);
    setTakeProfitPrice(snapshot.takeProfitPrice);
    setChartUrl(snapshot.chartUrl);
    setTags(snapshot.tags);
    setNotes(snapshot.notes);
    setFollowedPlan(snapshot.followedPlan);
    setPlanned(snapshot.planned);
    setShowExitTime(snapshot.showExitTime);
    setEntryTime(snapshot.entryTime);
    setExitTime(snapshot.exitTime);
    writeFormField("entry_price", snapshot.entryPrice);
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
      entryPrice: readFormField("entry_price"),
      exitPrice: readFormField("exit_price"),
      lotSize,
      entryTime,
      exitTime,
      showExitTime,
      followedPlan,
      planned,
      riskPercent,
      timeframe,
      session,
      setupType,
      emotionalState,
      stopLossPrice,
      takeProfitPrice,
      chartUrl,
      tags,
      notes,
    };

    setSymbol(DEFAULT_VALUES.symbol);
    setRiskPercent(DEFAULT_VALUES.risk_percent);
    setTimeframe(DEFAULT_VALUES.timeframe);
    setSession(DEFAULT_VALUES.session);
    setSetupType(DEFAULT_VALUES.setup_type);
    setEmotionalState(DEFAULT_VALUES.emotional_state);
    setLotSize(DEFAULT_VALUES.lot_size);
    setStopLossPrice("");
    setTakeProfitPrice("");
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
    stopLossPrice,
    takeProfitPrice,
    riskPercent,
    timeframe,
    session,
    setupType,
    emotionalState,
    showExitTime ? "exit_time" : "",
    chartUrl,
    tags,
    notes,
  ].filter(Boolean).length;

  const contextFields = (
    <>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label
            htmlFor={`${uid}-stop_loss_price`}
            className="spec-label mb-2 block"
          >
            Stop
          </label>
          <input
            type="number"
            id={`${uid}-stop_loss_price`}
            name="stop_loss_price"
            form={formId}
            inputMode="decimal"
            step="0.00001"
            value={stopLossPrice}
            onChange={(e) => setStopLossPrice(e.target.value)}
            placeholder="—"
            className="field"
          />
        </div>
        <div>
          <label
            htmlFor={`${uid}-take_profit_price`}
            className="spec-label mb-2 block"
          >
            Target
          </label>
          <input
            type="number"
            id={`${uid}-take_profit_price`}
            name="take_profit_price"
            form={formId}
            inputMode="decimal"
            step="0.00001"
            value={takeProfitPrice}
            onChange={(e) => setTakeProfitPrice(e.target.value)}
            placeholder="—"
            className="field"
          />
        </div>
        <div>
          <label
            htmlFor={`${uid}-risk_percent`}
            className="spec-label mb-2 block"
          >
            Risk %
          </label>
          <input
            type="number"
            id={`${uid}-risk_percent`}
            form={formId}
            inputMode="decimal"
            step="0.1"
            value={riskPercent}
            onChange={(e) => setRiskPercent(e.target.value)}
            placeholder="1.0"
            className="field"
          />
        </div>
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
            <span className="spec-label-strong">Set exit time</span>
          </button>

          {showExitTime && (
            <div>
              <label htmlFor={`${uid}-exit_time`} className="spec-label mb-2 block">
                Exit Time <span className="text-dim">/ local</span>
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
            {TIMEFRAMES.map((t) => (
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
            {SESSIONS.map((s) => (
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
            {SETUPS.map((s) => (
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
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              placeholder="AAPL"
              className="field font-medium tracking-wide"
            />
            <datalist id={symbolsListId}>
              {recentSymbols.map((sym) => (
                <option key={sym} value={sym} />
              ))}
            </datalist>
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
                Exit <span className="text-dim">/ opt</span>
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

          <div className="col-span-2 @4xl:col-span-1">
            <label
              htmlFor={`${uid}-lot_size`}
              className="spec-label mb-2 block"
            >
              Size
            </label>
            <input
              type="number"
              id={`${uid}-lot_size`}
              name="lot_size"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              value={lotSize}
              onChange={(e) => setLotSize(e.target.value)}
              placeholder="1.0"
              className="field"
            />
            <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto">
              {LOT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLotSize(preset)}
                  data-active={lotSize === preset}
                  className="chip shrink-0 active:scale-[0.97]"
                >
                  {preset}
                </button>
              ))}
            </div>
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

        {riskPercent && (
          <input type="hidden" name="risk_percent" value={riskPercent} />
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
        {stopLossPrice && (
          <input type="hidden" name="stop_loss_price" value={stopLossPrice} />
        )}
        {takeProfitPrice && (
          <input
            type="hidden"
            name="take_profit_price"
            value={takeProfitPrice}
          />
        )}
        {chartUrl && (
          <input type="hidden" name="chart_url" value={chartUrl} />
        )}
        {tags && <input type="hidden" name="tags" value={tags} />}
        {notes && <input type="hidden" name="notes" value={notes} />}

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="submit"
            className="btn btn-primary min-h-12 flex-1 sm:flex-none sm:px-8"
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
