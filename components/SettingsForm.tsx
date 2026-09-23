"use client";

import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import SubmitButton from "@/components/SubmitButton";
import {
  setSymbolEnabled,
  updateAccount,
  updateSymbolSpecs,
} from "@/app/profile-actions";
import { instrumentSpec, type SymbolSpecs } from "@/lib/instruments";
import { SIZING_BALANCE_OPTIONS } from "@/lib/options";
import type { SizingBalance } from "@/lib/profile";

export default function SettingsForm({
  currencies,
  baseCurrency,
  startingBalance,
  currentBalance,
  sizingBalance,
  defaultRiskPercent,
  symbols,
  symbolSpecs,
}: {
  currencies: string[];
  baseCurrency: string;
  startingBalance: number | null;
  currentBalance: number | null;
  sizingBalance: SizingBalance;
  defaultRiskPercent: number | null;
  symbols: string[];
  symbolSpecs: SymbolSpecs;
}) {
  const [rows, setRows] = useState<string[]>(symbols);
  const [custom, setCustom] = useState("");
  const [, startTransition] = useTransition();

  function remove(symbol: string) {
    setRows((prev) => prev.filter((row) => row !== symbol));
    startTransition(() => {
      void setSymbolEnabled(symbol, false);
    });
  }

  function addCustom() {
    const symbol = custom.trim().toUpperCase();
    if (!symbol) return;
    setRows((prev) =>
      prev.includes(symbol) ? prev : [symbol, ...prev]
    );
    setCustom("");
    startTransition(() => {
      void setSymbolEnabled(symbol, true);
    });
  }

  return (
    <div className="mt-8 space-y-10">
      <section className="reg-marks border border-hair bg-panel p-5 sm:p-6">
        <div className="mb-4 border-b border-hair pb-3">
          <span className="spec-label-strong">Account</span>
        </div>
        <form action={updateAccount} className="space-y-4">
          <div>
            <label htmlFor="base_currency" className="spec-label mb-2 block">
              Base currency
            </label>
            <select
              id="base_currency"
              name="base_currency"
              required
              defaultValue={baseCurrency}
              className="field field-select"
            >
              <option value="">—</option>
              {currencies.map((currency) => (
                <option key={currency} value={currency}>
                  {currency}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="starting_balance" className="spec-label mb-2 block">
              Original balance
            </label>
            <input
              id="starting_balance"
              name="starting_balance"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              required
              defaultValue={startingBalance ?? ""}
              placeholder="100000"
              className="field"
            />
          </div>
          <div>
            <label htmlFor="current_balance" className="spec-label mb-2 block">
              Current balance
            </label>
            <input
              id="current_balance"
              name="current_balance"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              required
              defaultValue={currentBalance ?? ""}
              placeholder="98000"
              className="field"
            />
            <p className="mt-2 text-xs leading-relaxed text-dim">
              What your account is worth right now. Saving re-anchors it, so
              trades logged from here adjust it automatically.
            </p>
          </div>
          <div>
            <label htmlFor="sizing_balance" className="spec-label mb-2 block">
              Size positions from
            </label>
            <select
              id="sizing_balance"
              name="sizing_balance"
              required
              defaultValue={sizingBalance}
              className="field field-select"
            >
              {SIZING_BALANCE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="default_risk_percent"
              className="spec-label mb-2 block"
            >
              Default risk per trade <span className="text-dim">/ optional</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="default_risk_percent"
                name="default_risk_percent"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.1"
                defaultValue={defaultRiskPercent ?? ""}
                placeholder="1.0"
                className="field max-w-32"
              />
              <span className="spec-label">%</span>
            </div>
          </div>
          <SubmitButton
            className="btn btn-primary min-h-12 w-full sm:w-auto sm:px-8"
            pendingText="Saving…"
          >
            Save account
          </SubmitButton>
        </form>
      </section>

      <section className="reg-marks border border-hair bg-panel p-5 sm:p-6">
        <div className="mb-4 border-b border-hair pb-3">
          <span className="spec-label-strong">Symbols</span>
        </div>
        <p className="mb-4 text-xs leading-relaxed text-dim">
          These appear as one-tap chips when you log a trade. Remove one to drop
          it from the journal.
        </p>

        <div className="flex flex-wrap gap-1.5">
          {rows.map((symbol) => (
            <span key={symbol} className="chip min-h-9 gap-1.5 pr-1.5">
              {symbol}
              <button
                type="button"
                onClick={() => remove(symbol)}
                aria-label={`Remove ${symbol}`}
                className="-mr-0.5 flex h-5 w-5 items-center justify-center text-dim transition-colors hover:text-ink"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </span>
          ))}
        </div>

        <div className="mt-4 flex gap-2">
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
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            Add
          </button>
        </div>
      </section>

      <section className="reg-marks border border-hair bg-panel p-5 sm:p-6">
        <div className="mb-4 border-b border-hair pb-3">
          <span className="spec-label-strong">Contract sizes</span>
        </div>
        <p className="mb-4 text-xs leading-relaxed text-dim">
          Units per 1.0 lot, for accurate position sizing. Leave blank to use the
          built-in value for that symbol. “Step” forces lots to round down (0 =
          exact).
        </p>

        {rows.length === 0 ? (
          <p className="text-sm text-dim">Add a symbol to set its contract size.</p>
        ) : (
          <form action={updateSymbolSpecs} className="space-y-3">
            <div className="grid grid-cols-[1fr_6rem_5rem] gap-2">
              <span className="spec-label">Symbol</span>
              <span className="spec-label">Contract</span>
              <span className="spec-label">Step</span>
            </div>
            {rows.map((symbol) => {
              const builtin = instrumentSpec(symbol).contractSize;
              return (
                <div
                  key={symbol}
                  className="grid grid-cols-[1fr_6rem_5rem] items-center gap-2"
                >
                  <span className="data truncate text-sm">{symbol}</span>
                  <input
                    type="number"
                    name={`contract:${symbol}`}
                    inputMode="decimal"
                    min="0"
                    step="any"
                    defaultValue={symbolSpecs[symbol]?.contractSize ?? ""}
                    placeholder={String(builtin)}
                    className="field min-h-9 text-sm"
                  />
                  <input
                    type="number"
                    name={`step:${symbol}`}
                    inputMode="decimal"
                    min="0"
                    step="any"
                    defaultValue={symbolSpecs[symbol]?.lotStep ?? ""}
                    placeholder="0"
                    className="field min-h-9 text-sm"
                  />
                </div>
              );
            })}
            <SubmitButton
              className="btn min-h-11 w-full sm:w-auto sm:px-8"
              pendingText="Saving…"
            >
              Save contract sizes
            </SubmitButton>
          </form>
        )}
      </section>
    </div>
  );
}
