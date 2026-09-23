import { requireUser } from "@/lib/supabase/server";
import { getProfile } from "@/lib/profile";
import { getFrequencyLists, getRecentSymbols } from "@/lib/db";
import { CURRENCIES } from "@/lib/options";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import PageTransition from "@/components/PageTransition";
import SettingsForm from "@/components/SettingsForm";

export const dynamic = "force-dynamic";

/** Account + symbol settings. Reached from the profile menu. */
export default async function SettingsPage() {
  const user = await requireUser();
  const [profile, frequency, recent] = await Promise.all([
    getProfile(user.id),
    getFrequencyLists(user.id, 12),
    getRecentSymbols(user.id, 12),
  ]);

  const hidden = new Set(profile?.hidden_symbols ?? []);
  // Union every source the log form's chips draw from, so anything that shows
  // up as a chip can also be removed here.
  const symbols = Array.from(
    new Set([...(profile?.symbols ?? []), ...frequency.symbols, ...recent])
  ).filter((symbol) => !hidden.has(symbol));

  return (
    <PageTransition className="bg-page text-ink">
      <div className="mx-auto max-w-2xl px-4 pb-10 xl:max-w-3xl">
        <h1 className="display-md text-2xl">Settings</h1>
        <p className="mt-3 text-sm leading-relaxed text-dim">
          Your account details and the symbols that show up when you log a trade.
        </p>

        <section className="reg-marks mt-6 flex flex-col gap-4 border border-hair bg-panel p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <span className="spec-label-strong">Profile setup</span>
            <p className="mt-2 text-xs leading-relaxed text-dim">
              Update your experience, account type, and the setups, symbols and
              sessions you trade.
            </p>
          </div>
          <Link
            href="/onboarding?edit=1"
            className="btn btn-primary min-h-12 w-full shrink-0 sm:w-auto sm:px-8"
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
            Edit setup
          </Link>
        </section>

        <SettingsForm
          currencies={[...CURRENCIES]}
          baseCurrency={profile?.base_currency ?? ""}
          startingBalance={profile?.starting_balance ?? null}
          currentBalance={profile?.current_balance ?? null}
          sizingBalance={profile?.sizing_balance ?? "current"}
          defaultRiskPercent={profile?.default_risk_percent ?? null}
          symbols={symbols}
          symbolSpecs={profile?.symbol_specs ?? {}}
        />
      </div>
    </PageTransition>
  );
}
