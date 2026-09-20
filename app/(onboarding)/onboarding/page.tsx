import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/profile";
import { TOTAL_STEPS } from "./steps";

export const dynamic = "force-dynamic";

/**
 * Entry point for onboarding. Resumes at the saved step (or step 1), and
 * bounces completed users to the app unless they explicitly opted into a
 * re-run with `?edit=1`.
 */
export default async function OnboardingIndex({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const profile = await getCurrentProfile();

  if (profile?.onboarding_completed_at && edit !== "1") {
    redirect("/");
  }

  const resume = edit === "1" ? 1 : profile?.onboarding_step ?? 0;
  const step = Math.min(Math.max(resume, 1), TOTAL_STEPS);
  redirect(`/onboarding/${step}`);
}
