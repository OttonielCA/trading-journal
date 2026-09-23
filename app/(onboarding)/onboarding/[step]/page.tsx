import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { getProfile, type Profile } from "@/lib/profile";
import {
  ACCOUNT_TYPES,
  CURRENCIES,
  EXPERIENCE_LEVELS,
  GOALS,
  MARKETS,
  REFERRAL_SOURCES,
  SESSIONS,
  SETUPS,
  SIZING_BALANCE_OPTIONS,
  SYMBOLS_BY_MARKET,
  TIMEFRAMES,
  TRADING_STYLES,
  type Option,
} from "@/lib/options";
import { Progress } from "@/components/ui/progress";
import PageTransition from "@/components/PageTransition";
import SubmitButton from "@/components/SubmitButton";
import Wordmark from "@/components/Wordmark";
import OptionChips from "@/components/onboarding/OptionChips";
import MarketSymbolPicker from "@/components/onboarding/MarketSymbolPicker";
import { finishOnboarding, saveOnboardingStep } from "../actions";
import { STEP_META, TOTAL_STEPS } from "../steps";

export const dynamic = "force-dynamic";

const toOptions = (values: readonly string[]): Option[] =>
  values.map((value) => ({ value, label: value }));

const ALL_SYMBOLS = toOptions(
  Array.from(new Set(Object.values(SYMBOLS_BY_MARKET).flat()))
);

function labelOf(options: Option[], value: string | null | undefined): string {
  if (!value) return "—";
  return options.find((o) => o.value === value)?.label ?? value;
}

function listLabels(
  options: Option[],
  values: string[] | null | undefined
): string {
  if (!values || values.length === 0) return "—";
  return values.map((value) => labelOf(options, value)).join(", ");
}

function formatMoney(value: number | null): string {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-US").format(value);
}

export default async function OnboardingStepPage({
  params,
  searchParams,
}: {
  params: Promise<{ step: string }>;
  searchParams: Promise<{ error?: string; resume?: string }>;
}) {
  const { step: stepParam } = await params;
  const { error, resume } = await searchParams;
  const step = Number(stepParam);
  if (!Number.isInteger(step) || step < 1 || step > TOTAL_STEPS) {
    redirect("/onboarding");
  }

  const user = await requireUser();
  const profile = await getProfile(user.id);
  const meta = STEP_META[step];
  const progress = (step / TOTAL_STEPS) * 100;
  const editing = Boolean(profile?.onboarding_completed_at);
  const action = step === TOTAL_STEPS ? finishOnboarding : saveOnboardingStep;

  return (
    <PageTransition className="min-h-dvh bg-page text-ink">
      <header className="border-b border-hair px-5 pb-4 pt-5">
        <div className="mx-auto w-full max-w-xl">
          <div className="flex items-center justify-between">
            <h1 className="text-lg text-ink">
              <Wordmark />
            </h1>
            {editing && (
              <Link href="/" className="spec-label underline-offset-4 hover:underline">
                Cancel
              </Link>
            )}
          </div>
          <div className="mt-5 flex items-baseline justify-between">
            <span className="spec-label">
              Step {step} / {TOTAL_STEPS}
            </span>
            <span className="spec-label">{meta.kicker}</span>
          </div>
          <div className="mt-2">
            <Progress value={progress} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl px-5 py-8">
        <h1 className="display-md text-2xl">{meta.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-dim">{meta.blurb}</p>

        <form action={action} className="mt-8 space-y-6">
          <input type="hidden" name="step" value={step} />
          {resume === "1" && (
            <input type="hidden" name="resume" value="1" />
          )}

          {error && (
            <div className="border border-loss px-4 py-3 font-data text-xs uppercase tracking-[0.1em] text-loss">
              {error}
            </div>
          )}

          {step === 1 && (
            <div>
              <label htmlFor="display_name" className="spec-label mb-2 block">
                Name <span className="text-dim">/ optional</span>
              </label>
              <input
                id="display_name"
                name="display_name"
                defaultValue={profile?.display_name ?? ""}
                autoComplete="name"
                placeholder="What should we call you?"
                className="field"
              />
            </div>
          )}

          {step === 2 && (
            <>
              <div>
                <span className="spec-label mb-2 block">Experience</span>
                <OptionChips
                  name="experience_level"
                  options={EXPERIENCE_LEVELS}
                  defaultValue={
                    profile?.experience_level ? [profile.experience_level] : []
                  }
                />
              </div>
              <div>
                <span className="spec-label mb-2 block">Account type</span>
                <OptionChips
                  name="account_type"
                  options={ACCOUNT_TYPES}
                  defaultValue={profile?.account_type ? [profile.account_type] : []}
                />
              </div>
            </>
          )}

          {step === 3 && (
            <MarketSymbolPicker
              marketsDefault={profile?.markets ?? []}
              symbolsDefault={profile?.symbols ?? []}
            />
          )}

          {step === 4 && (
            <>
              <div>
                <label htmlFor="base_currency" className="spec-label mb-2 block">
                  Base currency
                </label>
                <select
                  id="base_currency"
                  name="base_currency"
                  required
                  defaultValue={profile?.base_currency ?? ""}
                  className="field field-select"
                >
                  <option value="">—</option>
                  {CURRENCIES.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="starting_balance"
                  className="spec-label mb-2 block"
                >
                  Original account balance
                </label>
                <input
                  id="starting_balance"
                  name="starting_balance"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  required
                  defaultValue={profile?.starting_balance ?? ""}
                  placeholder="100000"
                  className="field"
                />
              </div>
              <div>
                <label
                  htmlFor="current_balance"
                  className="spec-label mb-2 block"
                >
                  Current account balance
                </label>
                <input
                  id="current_balance"
                  name="current_balance"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  required
                  defaultValue={profile?.current_balance ?? ""}
                  placeholder="98000"
                  className="field"
                />
                <p className="mt-2 text-xs leading-relaxed text-dim">
                  What your account is worth right now. Trades you log from here
                  adjust it automatically.
                </p>
              </div>
              <div>
                <span className="spec-label mb-2 block">Size positions from</span>
                <OptionChips
                  name="sizing_balance"
                  options={SIZING_BALANCE_OPTIONS}
                  defaultValue={[profile?.sizing_balance ?? "current"]}
                />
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
                    defaultValue={profile?.default_risk_percent ?? ""}
                    placeholder="1.0"
                    className="field max-w-32"
                  />
                  <span className="spec-label">%</span>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-dim">
                Your balances stay in your journal and are never shared. You can
                change anything about your account later in Settings.
              </p>
            </>
          )}

          {step === 5 && (
            <>
              <div>
                <span className="spec-label mb-2 block">Style</span>
                <OptionChips
                  name="trading_style"
                  options={TRADING_STYLES}
                  defaultValue={profile?.trading_style ? [profile.trading_style] : []}
                />
              </div>
              <div>
                <span className="spec-label mb-2 block">Timeframes</span>
                <OptionChips
                  name="timeframes"
                  options={toOptions(TIMEFRAMES)}
                  defaultValue={profile?.timeframes ?? []}
                  multiple
                />
              </div>
              <div>
                <span className="spec-label mb-2 block">Sessions</span>
                <OptionChips
                  name="sessions"
                  options={toOptions(SESSIONS)}
                  defaultValue={profile?.sessions ?? []}
                  multiple
                />
              </div>
              <div>
                <span className="spec-label mb-2 block">Setups</span>
                <OptionChips
                  name="setups"
                  options={toOptions(SETUPS)}
                  defaultValue={profile?.setups ?? []}
                  multiple
                  allowCustom
                  placeholder="Add a setup"
                />
              </div>
            </>
          )}

          {step === 6 && (
            <>
              <div>
                <span className="spec-label mb-2 block">Goals</span>
                <OptionChips
                  name="goals"
                  options={GOALS}
                  defaultValue={profile?.goals ?? []}
                  multiple
                />
              </div>
              <div>
                <label htmlFor="referral_source" className="spec-label mb-2 block">
                  How did you hear about chrt?
                </label>
                <select
                  id="referral_source"
                  name="referral_source"
                  defaultValue={profile?.referral_source ?? ""}
                  className="field field-select"
                >
                  <option value="">—</option>
                  {REFERRAL_SOURCES.map((source) => (
                    <option key={source.value} value={source.value}>
                      {source.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="goals_note" className="spec-label mb-2 block">
                  Anything you want from chrt? <span className="text-dim">/ optional</span>
                </label>
                <textarea
                  id="goals_note"
                  name="goals_note"
                  rows={3}
                  defaultValue={profile?.goals_note ?? ""}
                  placeholder="What would make this useful to you?"
                  className="field h-auto resize-none py-3 font-sans leading-relaxed sm:text-sm"
                />
              </div>
            </>
          )}

          {step === 7 && <Summary profile={profile} />}

          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            {step > 1 && (
              <Link
                href={`/onboarding/${step - 1}`}
                className="btn min-h-12 sm:flex-none sm:px-8"
              >
                Back
              </Link>
            )}
            <SubmitButton
              className="btn btn-primary min-h-12 flex-1"
              pendingText={step === TOTAL_STEPS ? "Finishing…" : "Saving…"}
            >
              {step === TOTAL_STEPS ? "Finish" : "Continue"}
            </SubmitButton>
            {step < TOTAL_STEPS && step !== 4 && (
              <button
                type="submit"
                name="skip"
                value="1"
                formNoValidate
                className="btn min-h-12 sm:flex-none sm:px-8"
              >
                Skip
              </button>
            )}
          </div>
        </form>
      </main>
    </PageTransition>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-b border-hair py-3">
      <span className="spec-label shrink-0">{label}</span>
      <span className="text-right text-sm text-ink">{value}</span>
    </div>
  );
}

function Summary({ profile }: { profile: Profile | undefined }) {
  if (!profile) {
    return (
      <p className="text-sm text-dim">
        Nothing saved yet — that&apos;s fine. You can adjust all of this later
        from your profile.
      </p>
    );
  }

  return (
    <div className="border-t border-hair">
      <SummaryRow label="Name" value={profile.display_name ?? "—"} />
      <SummaryRow
        label="Experience"
        value={labelOf(EXPERIENCE_LEVELS, profile.experience_level)}
      />
      <SummaryRow
        label="Account type"
        value={labelOf(ACCOUNT_TYPES, profile.account_type)}
      />
      <SummaryRow label="Markets" value={listLabels(MARKETS, profile.markets)} />
      <SummaryRow
        label="Symbols"
        value={listLabels(ALL_SYMBOLS, profile.symbols)}
      />
      <SummaryRow label="Currency" value={profile.base_currency ?? "—"} />
      <SummaryRow
        label="Original balance"
        value={formatMoney(profile.starting_balance)}
      />
      <SummaryRow
        label="Current balance"
        value={formatMoney(profile.current_balance)}
      />
      <SummaryRow
        label="Risk / trade"
        value={
          profile.default_risk_percent != null
            ? `${profile.default_risk_percent}%`
            : "—"
        }
      />
      <SummaryRow
        label="Style"
        value={labelOf(TRADING_STYLES, profile.trading_style)}
      />
      <SummaryRow
        label="Timeframes"
        value={listLabels(toOptions(TIMEFRAMES), profile.timeframes)}
      />
      <SummaryRow
        label="Sessions"
        value={listLabels(toOptions(SESSIONS), profile.sessions)}
      />
      <SummaryRow
        label="Setups"
        value={listLabels(toOptions(SETUPS), profile.setups)}
      />
      <SummaryRow label="Goals" value={listLabels(GOALS, profile.goals)} />
      <SummaryRow
        label="Heard via"
        value={labelOf(REFERRAL_SOURCES, profile.referral_source)}
      />
    </div>
  );
}
