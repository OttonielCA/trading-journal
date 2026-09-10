"use client";

import { editTrade } from "@/app/actions";
import { Trade } from "@/lib/db";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface EditTradeFormProps {
  trade: Trade;
}

function toLocalDatetimeInput(unixSeconds: number) {
  const d = new Date(unixSeconds * 1000);
  const offsetMs = d.getTimezoneOffset() * 60000;
  const local = new Date(d.getTime() - offsetMs);
  return local.toISOString().slice(0, 16);
}

export default function EditTradeForm({ trade }: EditTradeFormProps) {
  const router = useRouter();
  const [direction, setDirection] = useState<"long" | "short">(
    trade.direction
  );
  const [lotSize, setLotSize] = useState(
    trade.lot_size !== null && trade.lot_size !== undefined
      ? String(trade.lot_size)
      : ""
  );

  async function handleSubmit(formData: FormData) {
    await editTrade(trade.id!, formData);
    router.push(`/trades/${trade.id}`);
  }

  return (
    <form
      action={handleSubmit}
      className="border border-white/20 bg-black p-6"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="symbol" className="brutalist-label">
              Symbol
            </label>
            <input
              type="text"
              id="symbol"
              name="symbol"
              required
              defaultValue={trade.symbol}
              autoComplete="off"
              className="brutalist-input text-[15px]"
            />
          </div>

          <div>
            <label className="brutalist-label">Direction</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDirection("long")}
                className={`flex-1 h-11 border transition-all text-sm tracking-wider font-medium ${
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
                className={`flex-1 h-11 border transition-all text-sm tracking-wider font-medium ${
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

        <div>
          <label htmlFor="entry_time" className="brutalist-label">
            Entry Date/Time
          </label>
          <input
            type="datetime-local"
            id="entry_time"
            name="entry_time"
            defaultValue={toLocalDatetimeInput(trade.entry_time)}
            className="brutalist-input text-[15px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="entry_price" className="brutalist-label">
              Entry Price
            </label>
            <input
              type="number"
              id="entry_price"
              name="entry_price"
              required
              step="0.01"
              defaultValue={trade.entry_price}
              className="brutalist-input text-[15px]"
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
              step="0.01"
              defaultValue={trade.exit_price ?? ""}
              className="brutalist-input text-[15px]"
            />
          </div>

          <div>
            <label htmlFor="lot_size" className="brutalist-label">
              Lot Size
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
              className="brutalist-input text-[15px]"
            />
            <div className="flex gap-2 mt-2">
              <button type="button" onClick={() => setLotSize("0.01")} className="text-xs px-2 py-1 border border-white/20 hover:border-white/40 transition-colors">0.01</button>
              <button type="button" onClick={() => setLotSize("0.1")} className="text-xs px-2 py-1 border border-white/20 hover:border-white/40 transition-colors">0.1</button>
              <button type="button" onClick={() => setLotSize("1.0")} className="text-xs px-2 py-1 border border-white/20 hover:border-white/40 transition-colors">1.0</button>
              <button type="button" onClick={() => setLotSize("5.0")} className="text-xs px-2 py-1 border border-white/20 hover:border-white/40 transition-colors">5.0</button>
              <button type="button" onClick={() => setLotSize("10.0")} className="text-xs px-2 py-1 border border-white/20 hover:border-white/40 transition-colors">10</button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
              step="0.01"
              defaultValue={trade.stop_loss_price ?? ""}
              className="brutalist-input text-[15px]"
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
              step="0.01"
              defaultValue={trade.take_profit_price ?? ""}
              className="brutalist-input text-[15px]"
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
              step="0.1"
              defaultValue={trade.risk_percent ?? ""}
              className="brutalist-input text-[15px]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="timeframe" className="brutalist-label">
              Timeframe{" "}
              <span className="text-white/40 font-normal lowercase">
                (optional)
              </span>
            </label>
            <select
              id="timeframe"
              name="timeframe"
              defaultValue={trade.timeframe ?? ""}
              className="brutalist-input text-[15px]"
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
              Session{" "}
              <span className="text-white/40 font-normal lowercase">
                (optional)
              </span>
            </label>
            <select
              id="session"
              name="session"
              defaultValue={trade.session ?? ""}
              className="brutalist-input text-[15px]"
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
              Setup Type{" "}
              <span className="text-white/40 font-normal lowercase">
                (optional)
              </span>
            </label>
            <select
              id="setup_type"
              name="setup_type"
              defaultValue={trade.setup_type ?? ""}
              className="brutalist-input text-[15px]"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="emotional_state" className="brutalist-label">
              Emotional State{" "}
              <span className="text-white/40 font-normal lowercase">
                (optional)
              </span>
            </label>
            <select
              id="emotional_state"
              name="emotional_state"
              defaultValue={trade.emotional_state ?? ""}
              className="brutalist-input text-[15px]"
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
              defaultValue={trade.chart_url ?? ""}
              placeholder="https://tradingview.com/..."
              className="brutalist-input text-[15px]"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="followed_plan"
            name="followed_plan"
            defaultChecked={!!trade.followed_plan}
            className="w-5 h-5 border border-white/20 bg-black checked:bg-white"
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
            defaultValue={trade.tags ?? ""}
            placeholder="Support Bounce, NY Session"
            className="brutalist-input text-[15px]"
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
            defaultValue={trade.notes ?? ""}
            placeholder="Trade setup, market conditions, reasons for entry..."
            className="w-full px-4 py-3 border border-white/20 bg-black text-white placeholder-white/40 focus:border-white/40 focus:outline-none transition-colors text-[15px] resize-none"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button type="submit" className="brutalist-button-primary">
            Update Trade
          </button>
        </div>
      </div>
    </form>
  );
}
