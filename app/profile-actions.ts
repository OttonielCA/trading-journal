"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import {
  setSymbolEnabled as setSymbolEnabledRow,
  setSymbolSpecs,
  updateAccountSettings,
} from "@/lib/profile";
import type { SymbolSpecs } from "@/lib/instruments";
import { CURRENCIES } from "@/lib/options";

function revalidateSettings() {
  revalidatePath("/");
  revalidatePath("/settings");
}

/** Saves the account fields (currency, balance, default risk) from Settings. */
export async function updateAccount(formData: FormData) {
  const user = await requireUser();

  const currency = String(formData.get("base_currency") ?? "")
    .trim()
    .toUpperCase();
  const balance = Number(formData.get("account_balance"));
  const riskRaw = String(formData.get("default_risk_percent") ?? "").trim();
  const risk = riskRaw === "" ? null : Number(riskRaw);

  const validCurrency = (CURRENCIES as readonly string[]).includes(currency);
  if (!validCurrency || !Number.isFinite(balance) || balance <= 0) return;

  await updateAccountSettings(user.id, {
    base_currency: currency,
    account_balance: balance,
    default_risk_percent:
      risk != null && Number.isFinite(risk) && risk >= 0 ? risk : null,
  });
  revalidateSettings();
}

/** Turns a symbol chip on (in `symbols`) or off (removed + hidden). */
export async function setSymbolEnabled(symbol: string, enabled: boolean) {
  const user = await requireUser();
  await setSymbolEnabledRow(user.id, symbol, enabled);
  revalidateSettings();
}

/**
 * Saves per-symbol contract-size / lot-step overrides. Fields are named
 * `contract:<SYMBOL>` and `step:<SYMBOL>`; blanks fall back to the built-in
 * instrument table.
 */
export async function updateSymbolSpecs(formData: FormData) {
  const user = await requireUser();

  const specs: SymbolSpecs = {};
  for (const [key, raw] of formData.entries()) {
    const [prefix, symbol] = key.split(":");
    if (!symbol || typeof raw !== "string") continue;
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) continue;

    const spec = (specs[symbol] ??= {});
    if (prefix === "contract") spec.contractSize = value;
    else if (prefix === "step") spec.lotStep = value;
  }

  await setSymbolSpecs(user.id, specs);
  revalidateSettings();
}
