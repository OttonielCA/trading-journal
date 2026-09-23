"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import {
  completeOnboarding,
  upsertProfileStep,
  type AccountType,
  type ExperienceLevel,
  type ProfilePatch,
  type SizingBalance,
  type TradingStyle,
} from "@/lib/profile";
import {
  ACCOUNT_TYPES,
  EXPERIENCE_LEVELS,
  CURRENCIES,
  REFERRAL_SOURCES,
  SIZING_BALANCE_OPTIONS,
  TRADING_STYLES,
} from "@/lib/options";
import { TOTAL_STEPS } from "./steps";

function text(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function number(formData: FormData, name: string): number | null {
  const raw = text(formData, name);
  if (raw == null) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function list(formData: FormData, name: string): string[] {
  return Array.from(
    new Set(
      formData
        .getAll(name)
        .filter((v): v is string => typeof v === "string")
        .map((v) => v.trim())
        .filter(Boolean)
    )
  );
}

/** Restricts a submitted value to a known enum, else null. */
function pick<T extends string>(
  raw: string | null,
  allowed: { value: string }[]
): T | null {
  return raw && allowed.some((o) => o.value === raw) ? (raw as T) : null;
}

/** The patch a given step contributes. Unknown steps write nothing. */
function buildPatch(step: number, formData: FormData): ProfilePatch {
  switch (step) {
    case 1:
      return { display_name: text(formData, "display_name") };
    case 2:
      return {
        experience_level: pick<ExperienceLevel>(text(formData, "experience_level"), EXPERIENCE_LEVELS),
        account_type: pick<AccountType>(text(formData, "account_type"), ACCOUNT_TYPES),
      };
    case 3:
      return {
        markets: list(formData, "markets"),
        symbols: list(formData, "symbols"),
      };
    case 4: {
      const now = Math.floor(Date.now() / 1000);
      return {
        base_currency: pick<string>(text(formData, "base_currency"), [...CURRENCIES].map((value) => ({ value }))),
        starting_balance: number(formData, "starting_balance"),
        current_balance: number(formData, "current_balance"),
        sizing_balance:
          pick<SizingBalance>(
            text(formData, "sizing_balance"),
            SIZING_BALANCE_OPTIONS
          ) ?? "current",
        default_risk_percent: number(formData, "default_risk_percent"),
        balance_as_of: now,
        balance_setup_completed_at: now,
      };
    }
    case 5:
      return {
        trading_style: pick<TradingStyle>(text(formData, "trading_style"), TRADING_STYLES),
        timeframes: list(formData, "timeframes"),
        sessions: list(formData, "sessions"),
        setups: list(formData, "setups"),
      };
    case 6:
      return {
        goals: list(formData, "goals"),
        referral_source: pick<string>(text(formData, "referral_source"), REFERRAL_SOURCES),
        goals_note: text(formData, "goals_note"),
      };
    default:
      return {};
  }
}

function readStep(formData: FormData): number {
  const step = Number(formData.get("step"));
  if (!Number.isInteger(step) || step < 1 || step > TOTAL_STEPS) {
    redirect("/onboarding");
  }
  return step;
}

/**
 * Saves one wizard step and advances. "Skip" advances without writing the
 * step's fields, so a resumed run keeps whatever was already stored. The
 * resume pointer is `step + 1` (the next step to show).
 *
 * Step 4 (account) is mandatory: balance and base currency are required, and
 * the `resume` flag (set when the app gate sends an existing account back to
 * fill them in) finishes setup and returns to the app instead of walking the
 * remaining steps.
 */
export async function saveOnboardingStep(formData: FormData) {
  const user = await requireUser();
  const step = readStep(formData);
  const skipped = formData.get("skip") != null;
  const resume = formData.get("resume") === "1";

  if (step === 4) {
    const starting = number(formData, "starting_balance");
    const current = number(formData, "current_balance");
    const currency = text(formData, "base_currency");
    if (
      skipped ||
      starting == null ||
      starting <= 0 ||
      current == null ||
      current <= 0 ||
      !currency
    ) {
      redirect(
        `/onboarding/4?error=${encodeURIComponent(
          "Enter your original and current balance and a base currency"
        )}${resume ? "&resume=1" : ""}`
      );
    }
  }

  const patch = skipped ? {} : buildPatch(step, formData);
  await upsertProfileStep(user.id, step + 1, patch);
  revalidatePath("/");

  if (step === 4 && resume) {
    await completeOnboarding(user.id, TOTAL_STEPS + 1);
    redirect("/");
  }

  redirect(step >= TOTAL_STEPS ? "/onboarding" : `/onboarding/${step + 1}`);
}

/** Marks setup done and sends the user to the greeting route. */
export async function finishOnboarding() {
  const user = await requireUser();
  await completeOnboarding(user.id, TOTAL_STEPS + 1);
  revalidatePath("/");
  redirect("/welcome");
}
