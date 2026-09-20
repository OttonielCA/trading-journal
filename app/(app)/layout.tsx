import { redirect } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import AppToaster from "@/components/Toaster";
import PwaInstallPrompt from "@/components/PwaInstallPrompt";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import SessionKeeper from "@/components/SessionKeeper";
import PageHeader from "@/components/PageHeader";
import { getCurrentProfile } from "@/lib/profile";
import { getFrequencyLists } from "@/lib/db";
import { buildPersonalization } from "@/lib/personalization";
import { PersonalizationProvider } from "@/components/TradePersonalization";
import { QuickLogProvider } from "@/components/QuickLogController";
import { RecallSheetProvider } from "@/components/RecallSheetController";

/**
 * Authenticated app shell. It lives in a route group rather than the root
 * layout so the auth pages (`/login`, `/signup`) never download the header,
 * dock, drawers, toasts, or the Supabase browser SDK.
 *
 * Also the onboarding gate: any account without a completed profile (new
 * signups and pre-existing accounts alike) is sent to the wizard. The profile
 * and most-used trade values are turned into form personalization here, once,
 * and shared with every client form through context.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();
  if (!profile?.onboarding_completed_at) {
    redirect("/onboarding");
  }
  // Balance and currency are required for risk-based sizing; send an account
  // missing them back to the account step, which finishes and returns here.
  if (
    profile.account_balance == null ||
    profile.account_balance <= 0 ||
    !profile.base_currency
  ) {
    redirect("/onboarding/4?resume=1");
  }

  const frequency = await getFrequencyLists(profile.user_id);
  const personalization = buildPersonalization(profile, frequency);

  return (
    <PersonalizationProvider value={personalization}>
      <QuickLogProvider>
        <RecallSheetProvider>
          <div className="app-enter flex min-h-dvh flex-col">
            <PageHeader />
            <main className="flex-1">{children}</main>
            <PwaInstallPrompt />
            <BottomNav />
            <AppToaster />
            <ServiceWorkerRegister />
            <SessionKeeper />
          </div>
        </RecallSheetProvider>
      </QuickLogProvider>
    </PersonalizationProvider>
  );
}
