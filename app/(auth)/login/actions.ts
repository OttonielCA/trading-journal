"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getOrigin } from "@/lib/origin";
import { emailExists } from "@/lib/db";
import { getProfile } from "@/lib/profile";

const EMAIL_TAKEN =
  "An account with this email already exists. Sign in instead.";

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    redirect("/login?error=Enter+your+email+and+password");
  }

  const supabase = createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/");
}

export async function signUp(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm_password") ?? "");

  if (!email || !password) {
    redirect("/signup?error=Enter+your+email+and+password");
  }
  if (password.length < 8) {
    redirect("/signup?error=Password+must+be+at+least+8+characters");
  }
  if (password !== confirm) {
    redirect("/signup?error=Passwords+do+not+match");
  }

  // Reject a duplicate before creating anything. If the lookup itself fails
  // (e.g. a permissions or connectivity issue), fall through to the signUp
  // result below rather than blocking a legitimate registration.
  try {
    if (await emailExists(email)) {
      redirect(`/signup?error=${encodeURIComponent(EMAIL_TAKEN)}`);
    }
  } catch {
    // Handled by the duplicate detection below.
  }

  const origin = await getOrigin();
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Send a freshly confirmed account straight into onboarding.
      emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    redirect(`/signup?error=${encodeURIComponent(error.message)}`);
  }

  // With email confirmation enabled, Supabase deliberately obfuscates a
  // duplicate signup: instead of an error it returns the existing user with an
  // empty `identities` array. Treat that as "already registered" too, so a race
  // (or a missed pre-check) can't slip through.
  if (data.user?.identities?.length === 0) {
    redirect(`/signup?error=${encodeURIComponent(EMAIL_TAKEN)}`);
  }

  redirect(
    `/login?message=${encodeURIComponent(
      "Check your email to confirm your account, then sign in."
    )}`
  );
}

export async function getAccountProfile() {
  const {
    data: { user },
  } = await createSupabaseServerClient().auth.getUser();
  if (!user) return { email: null, name: null };
  const profile = await getProfile(user.id);
  return { email: user.email ?? null, name: profile?.display_name ?? null };
}

export async function signOut() {
  const supabase = createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
