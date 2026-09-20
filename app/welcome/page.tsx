import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { getProfile } from "@/lib/profile";
import WelcomeGreeting from "@/components/WelcomeGreeting";

export const dynamic = "force-dynamic";

/**
 * Post-onboarding greeting. A route of its own (outside the `(app)` group) so
 * the app shell is never rendered behind it — the user sees the welcome first,
 * taps through, and only then is the journal mounted.
 */
export default async function WelcomePage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile?.onboarding_completed_at) {
    redirect("/onboarding");
  }

  return <WelcomeGreeting name={profile.display_name ?? null} />;
}
