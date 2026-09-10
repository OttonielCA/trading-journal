"use client";

import { addTrade } from "@/app/actions";
import { useRef, useState, useEffect } from "react";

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

export default function TradeForm({ recentSymbols }: TradeFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const symbolInputRef = useRef<HTMLInputElement>(null);
  const [symbol, setSymbol] = useState("");
  const [direction, setDirection] = useState<"long" | "short">("long");
  const [showContext, setShowContext] = useState(false);
  const [lotSize, setLotSize] = useState("1.0");
  const [riskPercent, setRiskPercent] = useState("");
  const [timeframe, setTimeframe] = useState("");
  const [session, setSession] = useState("");
  const [setupType, setSetupType] = useState("");
  const [emotionalState, setEmotionalState] = useState("");

  // Load remembered values from localStorage on mount.
  // Deliberately post-mount: an SSR-safe initial render requires the first
  // client render to match the server, so we hydrate from localStorage after.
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

  // Keyboard shortcuts handler (desktop only — hints are hidden on mobile)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Ctrl+Enter or Cmd+Enter: Submit form
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }

      // Ctrl+L: Focus and clear symbol field
      if (e.ctrlKey && e.key === "l" && !e.shiftKey) {
        e.preventDefault();
        setSymbol("");
        symbolInputRef.current?.focus();
      }

      // Ctrl+Shift+L: Toggle direction
      if (e.ctrlKey && e.shiftKey && e.key === "L") {
        e.preventDefault();
        setDirection((prev) => (prev === "long" ? "short" : "long"));
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  async function handleSubmit(formData: FormData) {
    await addTrade(formData);

    // Save remembered values to localStorage
    const rememberedValues: RememberedValues = {
      symbol: (formData.get("symbol") as string) || symbol,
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

    // Reset form but keep remembered values
    formRef.current?.reset();
    setDirection("long");
    setShowContext(false);
    // lotSize, timeframe, session, setupType, emotionalState stay as they are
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
  }

  return (
    <form
      ref={formRef}
      action={handleSubmit}
      id="log"
      className="@container border border-white/20 bg-black p-5 sm:p-6"
    >
      {/* ── Quick log: the minimum needed to record a trade ── */}
      <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4">
        <div>
          <label htmlFor="symbol" className="brutalist-label">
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
            className="brutalist-input text-base"
          />
          <datalist id="recent-symbols">
            {recentSymbols.map((sym) => (
              <option key={sym} value={sym} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="brutalist-label">Direction</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDirection("long")}
              className={`min-h-12 border transition-all text-sm tracking-wider font-medium ${
                direction === "long"
                  ? "border-white bg-white text-black"
                  : "border-white/20 bg-black text-white/60 hover:border-white/40"
              }`}
            >
              LONG
            </button>
            <button
              type="button"
              onClick={() => setDirection("short")}
              className={`min-h-12 border transition-all text-sm tracking-wider font-medium ${
                direction === "short"
                  ? "border-white bg-white text-black"
                  : "border-white/20 bg-black text-white/60 hover:border-white/40"
              }`}
            >
              SHORT
            </button>
          </div>
          <input type="hidden" name="direction" value={direction} />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 @4xl:grid-cols-3">
        <div>
          <label htmlFor="entry_price" className="brutalist-label">
            Entry Price
          </label>
          <input
            type="number"
            id="entry_price"
            name="entry_price"
            required
            inputMode="decimal"
            step="0.01"
            placeholder="2650.00"
            className="brutalist-input text-base"
          />
        </div>

        <div>
          <label htmlFor="exit_price" className="brutalist-label">
            Exit Price{" "}
            <span className="text-white/40 font-normal lowercase">
              (optional)
            </span>
          </label>
          <input
            type="number"
            id="exit_price"
            name="exit_price"
            inputMode="decimal"
            step="0.01"
            placeholder="2685.50"
            className="brutalist-input text-base"
          />
        </div>

        <div className="col-span-2 @4xl:col-span-1">
          <label htmlFor="lot_size" className="brutalist-label">
            Lot Size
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
            className="brutalist-input text-base"
          />
          <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
            {LOT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setLotSize(preset)}
                className={`min-h-9 shrink-0 px-3 text-xs transition-colors ${
                  lotSize === preset
                    ? "border border-white bg-white text-black"
                    : "border border-white/20 text-white/70 hover:border-white/40"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Hidden fallbacks so remembered values still submit when the
          context section is collapsed */}
      {!showContext && (
        <>
          <input type="hidden" name="followed_plan" value="on" />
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
            <input type="hidden" name="emotional_state" value={emotionalState} />
          )}
        </>
      )}

      {/* ── Add Context: risk, journaling fields, notes ── */}
      {showContext && (
        <div className="mt-5 space-y-5 border-t border-white/15 pt-5">
          <div className="text-xs tracking-wider text-white/60 uppercase">
            Context
          </div>

          <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-4">
            <div>
              <label htmlFor="stop_loss_price" className="brutalist-label">
                Stop Loss{" "}
                <span className="text-white/40 font-normal lowercase">
                  (optional)
                </span>
              </label>
              <input
                type="number"
                id="stop_loss_price"
                name="stop_loss_price"
                inputMode="decimal"
                step="0.01"
                placeholder="2635.00"
                className="brutalist-input text-base"
              />
            </div>

            <div>
              <label htmlFor="take_profit_price" className="brutalist-label">
                Take Profit{" "}
                <span className="text-white/40 font-normal lowercase">
                  (optional)
                </span>
              </label>
              <input
                type="number"
                id="take_profit_price"
                name="take_profit_price"
                inputMode="decimal"
                step="0.01"
                placeholder="2695.00"
                className="brutalist-input text-base"
              />
            </div>

            <div>
              <label htmlFor="risk_percent" className="brutalist-label">
                Risk %{" "}
                <span className="text-white/40 font-normal lowercase">
                  (optional)
                </span>
              </label>
              <input
                type="number"
                id="risk_percent"
                name="risk_percent"
                inputMode="decimal"
                step="0.1"
                value={riskPercent}
                onChange={(e) => setRiskPercent(e.target.value)}
                placeholder="1.0"
                className="brutalist-input text-base"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 @2xl:grid-cols-3 gap-4">
            <div>
              <label htmlFor="timeframe" className="brutalist-label">
                Timeframe
              </label>
              <select
                id="timeframe"
                name="timeframe"
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className="brutalist-input text-base"
              >
                <option value="">Select...</option>
                <option value="M5">M5</option>
                <option value="M15">M15</option>
                <option value="M30">M30</option>
                <option value="H1">H1</option>
                <option value="H4">H4</option>
                <option value="D1">D1</option>
              </select>
            </div>

            <div>
              <label htmlFor="session" className="brutalist-label">
                Session
              </label>
              <select
                id="session"
                name="session"
                value={session}
                onChange={(e) => setSession(e.target.value)}
                className="brutalist-input text-base"
              >
                <option value="">Select...</option>
                <option value="Asian">Asian</option>
                <option value="London">London</option>
                <option value="New York">New York</option>
                <option value="Overlap">Overlap</option>
              </select>
            </div>

            <div>
              <label htmlFor="setup_type" className="brutalist-label">
                Setup Type
              </label>
              <select
                id="setup_type"
                name="setup_type"
                value={setupType}
                onChange={(e) => setSetupType(e.target.value)}
                className="brutalist-input text-base"
              >
                <option value="">Select...</option>
                <option value="Breakout">Breakout</option>
                <option value="Pullback">Pullback</option>
                <option value="Reversal">Reversal</option>
                <option value="Continuation">Continuation</option>
                <option value="Range">Range</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4">
            <div>
              <label htmlFor="emotional_state" className="brutalist-label">
                Emotional State
              </label>
              <select
                id="emotional_state"
                name="emotional_state"
                value={emotionalState}
                onChange={(e) => setEmotionalState(e.target.value)}
                className="brutalist-input text-base"
              >
                <option value="">Select...</option>
                <option value="Calm">Calm</option>
                <option value="Confident">Confident</option>
                <option value="Anxious">Anxious</option>
                <option value="Fearful">Fearful</option>
                <option value="FOMO">FOMO</option>
                <option value="Revenge">Revenge</option>
              </select>
            </div>

            <div>
              <label htmlFor="chart_url" className="brutalist-label">
                TradingView Chart{" "}
                <span className="text-white/40 font-normal lowercase">
                  (optional)
                </span>
              </label>
              <input
                type="url"
                id="chart_url"
                name="chart_url"
                inputMode="url"
                placeholder="https://tradingview.com/..."
                className="brutalist-input text-base"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="followed_plan"
              name="followed_plan"
              defaultChecked
              className="h-5 w-5 border border-white/20 bg-black checked:bg-white"
            />
            <label htmlFor="followed_plan" className="brutalist-label mb-0">
              Followed Trading Plan
            </label>
          </div>

          <div>
            <label htmlFor="tags" className="brutalist-label">
              Tags{" "}
              <span className="text-white/40 font-normal lowercase">
                (comma-separated)
              </span>
            </label>
            <input
              type="text"
              id="tags"
              name="tags"
              placeholder="Support Bounce, NY Session"
              className="brutalist-input text-base"
            />
          </div>

          <div>
            <label htmlFor="notes" className="brutalist-label">
              Notes
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              placeholder="Trade setup, market conditions, reasons for entry..."
              className="w-full px-4 py-3 border border-white/20 bg-black text-white placeholder-white/40 focus:border-white/40 focus:outline-none transition-colors text-base resize-none"
            />
          </div>
        </div>
      )}

      {/* ── Sticky save bar on mobile, static row on desktop ── */}
      <div className="save-bar sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 -mx-5 -mb-5 mt-5 border-t border-white/20 bg-black px-5 pb-4 pt-3 sm:static sm:mx-0 sm:mb-0 sm:border-0 sm:bg-transparent sm:p-0 sm:pt-2">
        <div className="flex gap-2.5 sm:gap-3">
          <button
            type="submit"
            className="brutalist-button-primary min-h-12 flex-1 px-3 text-xs sm:flex-none sm:px-6 sm:text-sm"
          >
            Save Trade
          </button>

          <button
            type="button"
            onClick={() => setShowContext((visible) => !visible)}
            className="brutalist-button min-h-12 flex-1 px-3 text-xs sm:flex-none sm:px-6 sm:text-sm"
            aria-expanded={showContext}
          >
            {showContext ? "Hide Context" : "Add Context"}
          </button>

          <button
            type="button"
            onClick={handleClearRemembered}
            className="brutalist-button min-h-12 px-3 text-xs sm:px-6 sm:text-sm"
            title="Clear remembered values"
          >
            Clear
          </button>
        </div>

        <div className="mt-3 hidden text-xs text-white/40 sm:block">
          <span className="inline-block mr-4">Ctrl+Enter to save</span>
          <span className="inline-block mr-4">Ctrl+L to focus symbol</span>
          <span className="inline-block">Ctrl+Shift+L to toggle direction</span>
        </div>
      </div>
    </form>
  );
}
