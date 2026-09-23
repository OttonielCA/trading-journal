"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import {
  markBalanceSetupSeen,
  setSymbolEnabled as setSymbolEnabledRow,
  setSymbolSpecs,
  updateAccountSettings,
  type AccountSettings,
  type SizingBalance,
} from "@/lib/profile";
import type { SymbolSpecs } from "@/lib/instruments";
import { CURRENCIES } from "@/lib/options";

function revalidateSettings() {
  revalidatePath("/");
  revalidatePath("/settings");
}

/**
 * Reads and validates the shared account form (Settings + the one-time balance
 * dialog). Returns the parsed settings, or a message the caller can surface.
 */
function parseAccountForm(
  formData: FormData
): { settings: AccountSettings } | { error: string } {
  const currency = String(formData.get("base_currency") ?? "")
    .trim()
    .toUpperCase();
  const starting = Number(formData.get("starting_balance"));
  const current = Number(formData.get("current_balance"));
  const sizingRaw = String(formData.get("sizing_balance") ?? "").trim();
  const hasRisk = formData.has("default_risk_percent");
  const riskRaw = String(formData.get("default_risk_percent") ?? "").trim();
  const risk = riskRaw === "" ? null : Number(riskRaw);

  const validCurrency = (CURRENCIES as readonly string[]).includes(currency);
  const validSizing = sizingRaw === "starting" || sizingRaw === "current";

  if (
    !validCurrency ||
    !Number.isFinite(starting) ||
    starting <= 0 ||
    !Number.isFinite(current) ||
    current <= 0 ||
    !validSizing
  ) {
    return {
      error: "Enter your original and current balance, currency, and sizing basis",
    };
  }

  const settings: AccountSettings = {
    base_currency: currency,
    starting_balance: starting,
    current_balance: current,
    sizing_balance: sizingRaw as SizingBalance,
  };
  // Absent (the balance dialog) leaves the stored default risk untouched.
  if (hasRisk) {
    settings.default_risk_percent =
      risk != null && Number.isFinite(risk) && risk >= 0 ? risk : null;
  }
  return { settings };
}

/** Saves the account fields from Settings (silent on invalid input). */
export async function updateAccount(formData: FormData) {
  const user = await requireUser();
  const parsed = parseAccountForm(formData);
  if ("error" in parsed) return;
  await updateAccountSettings(user.id, parsed.settings);
  revalidateSettings();
}

/**
 * Saves the account fields from the one-time balance dialog and returns a
 * result so the client can report validation errors.
 */
export async function completeBalanceSetup(formData: FormData) {
  const user = await requireUser();
  const parsed = parseAccountForm(formData);
  if ("error" in parsed) return { ok: false as const, error: parsed.error };
  await updateAccountSettings(user.id, parsed.settings);
  revalidateSettings();
  return { ok: true as const };
}

/**
 * Marks the balance dialog as seen without changing anything, so "Later" (or
 * dismissing it) never nags again. Settings remains the place to adjust.
 */
export async function dismissBalanceSetup() {
  const user = await requireUser();
  await markBalanceSetupSeen(user.id);
  revalidatePath("/");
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
