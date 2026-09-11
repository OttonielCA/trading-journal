"use client";

import { addTrade } from "@/app/actions";
import { useRef, useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";

interface TradeFormProps {
  recentSymbols: string[];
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

const LOT_PRESETS = ["0.01", "0.1", "1.0", "5.0", "10"];
const TIMEFRAMES = ["M5", "M15", "M30", "H1", "H4", "D1"];
const SESSIONS = ["Asian", "London", "New York", "Overlap"];
const SETUPS = ["Breakout", "Pullback", "Reversal", "Continuation", "Range"];
const EMOTIONS = ["Calm", "Confident", "Anxious", "Fearful", "FOMO", "Revenge"];

export default function TradeForm({ recentSymbols }: TradeFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const symbolInputRef = useRef<HTMLInputElement>(null);
  const [symbol, setSymbol] = useState("");
  const [direction, setDirection] = useState<"long" | "short">("long");
  const [contextOpen, setContextOpen] = useState(false);
  const [lotSize, setLotSize] = useState("1.0");
  const [riskPercent, setRiskPercent] = useState("");
  const [timeframe, setTimeframe] = useState("");
  const [session, setSession] = useState("");
  const [setupType, setSetupType] = useState("");
  const [emotionalState, setEmotionalState] = useState("");
  const [followedPlan, setFollowedPlan] = useState(true);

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
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }
      if (e.ctrlKey && e.key === "l" && !e.shiftKey) {
        e.preventDefault();
        setSymbol("");
        symbolInputRef.current?.focus();
      }
      if (e.ctrlKey && e.shiftKey && e.key === "L") {
        e.preventDefault();
        setDirection((prev) => (prev === "long" ? "short" : "long"));
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  async function handleSubmit(formData: FormData) {
    const loggedSymbol = (formData.get("symbol") as string) || symbol;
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
    toast.success("Trade logged", { description: loggedSymbol.toUpperCase() });
  }

  function handleClearRemembered() {
    setSymbol(DEFAULT_VALUES.symbol);
    setRiskPercent(DEFAULT_VALUES.risk_percent);
    setTimeframe(DEFAULT_VALUES.timeframe);
    setSession(DEFAULT_VALUES.session);
    setSetupType(DEFAULT_VALUES.setup_type);
    setEmotionalState(DEFAULT_VALUES.emotional_state);
    setLotSize(DEFAULT_VALUES.lot_size);
    if (typeof window !== "undefined") {
      localStorage.removeItem("tradeFormLastValues");
    }
    toast("Remembered values cleared");
  }

  const activeContextCount = [
    riskPercent,
    timeframe,
    session,
    setupType,
    emotionalState,
  ].filter(Boolean).length;

  return (
    <>
      <form
        ref={formRef}
        action={handleSubmit}
        id="log"
        className="reg-marks @container scroll-mt-24 border border-hair bg-panel p-5 sm:p-6"
      >
        <div className="mb-5 flex items-center justify-between border-b border-hair pb-3">
          <span className="spec-label-strong">New Entry</span>
          <span className="spec-label">
            {new Date()
              .toLocaleDateString("en-CA", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
              })
              .replace(/-/g, ".")}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2">
          <div>
            <label htmlFor="symbol" className="spec-label mb-2 block">
              Symbol
            </label>
            <input
              ref={symbolInputRef}
              type="text"
              id="symbol"
              name="symbol"
              required
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              list="recent-symbols"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              placeholder="AAPL"
              className="field font-medium tracking-wide"
            />
            <datalist id="recent-symbols">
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
                className="min-h-11 font-mono text-xs uppercase tracking-[0.14em] text-dim transition-colors data-[active=true]:bg-ink data-[active=true]:font-semibold data-[active=true]:text-page"
              >
                Long
              </button>
              <button
                type="button"
                onClick={() => setDirection("short")}
                data-active={direction === "short"}
                className="min-h-11 border-l border-hair font-mono text-xs uppercase tracking-[0.14em] text-dim transition-colors data-[active=true]:bg-ink data-[active=true]:font-semibold data-[active=true]:text-page"
              >
                Short
              </button>
            </div>
            <input type="hidden" name="direction" value={direction} />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 @4xl:grid-cols-3">
          <div>
            <label htmlFor="entry_price" className="spec-label mb-2 block">
              Entry
            </label>
            <input
              type="number"
              id="entry_price"
              name="entry_price"
              required
              inputMode="decimal"
              step="0.01"
              placeholder="2650.00"
              className="field"
            />
          </div>

          <div>
            <label htmlFor="exit_price" className="spec-label mb-2 block">
              Exit <span className="text-dim">/ opt</span>
            </label>
            <input
              type="number"
              id="exit_price"
              name="exit_price"
              inputMode="decimal"
              step="0.01"
              placeholder="—"
              className="field"
            />
          </div>

          <div className="col-span-2 @4xl:col-span-1">
            <label htmlFor="lot_size" className="spec-label mb-2 block">
              Size
            </label>
            <input
              type="number"
              id="lot_size"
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
        </div>

        {followedPlan && <input type="hidden" name="followed_plan" value="on" />}

        {!contextOpen && (
          <>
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
          </>
        )}

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="submit"
            className="btn btn-primary min-h-12 flex-1 sm:flex-none sm:px-8"
          >
            Save Trade
          </button>
          <button
            type="button"
            onClick={() => setContextOpen(true)}
            className="btn min-h-12 flex-1 sm:flex-none"
            aria-haspopup="dialog"
          >
            Add Context
            {activeContextCount > 0 && (
              <span className="stamp text-ink">+{activeContextCount}</span>
            )}
          </button>
          <button
            type="button"
            onClick={handleClearRemembered}
            className="btn min-h-12"
            title="Clear remembered values"
          >
            Clear
          </button>
        </div>

        <div className="mt-3 hidden font-mono text-[10px] uppercase tracking-[0.12em] text-dim sm:block">
          <span className="mr-5">⌘/Ctrl+↵ save</span>
          <span className="mr-5">⌘/Ctrl+L symbol</span>
          <span>⇧ toggle</span>
        </div>
      </form>

      <Drawer open={contextOpen} onOpenChange={setContextOpen} showSwipeHandle>
        <DrawerContent className="border-t border-hair bg-panel text-ink">
          <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
            <span className="spec-label-strong">Context</span>
            <DrawerTitle className="display-md mt-1 text-lg text-ink">
              Trade Detail
            </DrawerTitle>
          </DrawerHeader>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="stop_loss_price" className="spec-label mb-2 block">
                  Stop
                </label>
                <input
                  type="number"
                  id="stop_loss_price"
                  name="stop_loss_price"
                  form="log"
                  inputMode="decimal"
                  step="0.01"
                  placeholder="—"
                  className="field"
                />
              </div>
              <div>
                <label
                  htmlFor="take_profit_price"
                  className="spec-label mb-2 block"
                >
                  Target
                </label>
                <input
                  type="number"
                  id="take_profit_price"
                  name="take_profit_price"
                  form="log"
                  inputMode="decimal"
                  step="0.01"
                  placeholder="—"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="risk_percent" className="spec-label mb-2 block">
                  Risk %
                </label>
                <input
                  type="number"
                  id="risk_percent"
                  form="log"
                  inputMode="decimal"
                  step="0.1"
                  value={riskPercent}
                  onChange={(e) => setRiskPercent(e.target.value)}
                  placeholder="1.0"
                  className="field"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="timeframe" className="spec-label mb-2 block">
                  Timeframe
                </label>
                <select
                  id="timeframe"
                  form="log"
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
                <label htmlFor="session" className="spec-label mb-2 block">
                  Session
                </label>
                <select
                  id="session"
                  form="log"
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
                <label htmlFor="setup_type" className="spec-label mb-2 block">
                  Setup
                </label>
                <select
                  id="setup_type"
                  form="log"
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
                <label htmlFor="emotional_state" className="spec-label mb-2 block">
                  Emotion
                </label>
                <select
                  id="emotional_state"
                  form="log"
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
              <label htmlFor="chart_url" className="spec-label mb-2 block">
                TradingView Chart <span className="text-dim">/ opt</span>
              </label>
              <input
                type="url"
                id="chart_url"
                name="chart_url"
                form="log"
                inputMode="url"
                placeholder="https://tradingview.com/..."
                className="field sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor="tags" className="spec-label mb-2 block">
                Tags <span className="text-dim">/ comma-separated</span>
              </label>
              <input
                type="text"
                id="tags"
                name="tags"
                form="log"
                placeholder="Support Bounce, NY Session"
                className="field sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor="notes" className="spec-label mb-2 block">
                Notes
              </label>
              <textarea
                id="notes"
                name="notes"
                form="log"
                rows={3}
                placeholder="Setup, market conditions, reasons for entry..."
                className="field h-auto resize-none py-3 font-sans leading-relaxed sm:text-sm"
              />
            </div>

            <button
              type="button"
              onClick={() => setFollowedPlan((v) => !v)}
              data-active={followedPlan}
              className="flex w-full items-center gap-3 border border-hair px-3 py-3 text-left transition-colors data-[active=true]:border-ink"
            >
              <span
                className="flex h-5 w-5 items-center justify-center border border-hair-strong text-page data-[on=true]:bg-ink"
                data-on={followedPlan}
                aria-hidden
              >
                {followedPlan ? "✓" : ""}
              </span>
              <span className="spec-label-strong">Followed trading plan</span>
            </button>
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
    </>
  );
}
