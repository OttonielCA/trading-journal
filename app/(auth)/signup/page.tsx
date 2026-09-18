import Link from "next/link";
import { signUp } from "@/app/(auth)/login/actions";
import SubmitButton from "@/components/SubmitButton";
import PageTransition from "@/components/PageTransition";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <PageTransition className="flex min-h-screen flex-col justify-center bg-page px-5 py-10 text-ink">
      <div className="mx-auto w-full max-w-md">
        <h1 className="display-xl lowercase text-[15vw] leading-[0.85] sm:text-6xl">
          <span className="text-dim">[</span>signup<span className="text-dim">]</span>
        </h1>
        <p className="mt-4 max-w-xs text-sm text-dim">
          We&apos;ll email you a confirmation link.
        </p>

        {error && (
          <div className="mt-6 border border-loss px-4 py-3 font-data text-xs uppercase tracking-[0.1em] text-loss">
            {error}
          </div>
        )}

        <form action={signUp} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="spec-label mb-2 block">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="field"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="spec-label mb-2 block">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="field"
              placeholder="At least 8 characters"
            />
          </div>
          <div>
            <label htmlFor="confirm_password" className="spec-label mb-2 block">
              Confirm Password
            </label>
            <input
              id="confirm_password"
              name="confirm_password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="field"
              placeholder="Repeat password"
            />
          </div>
          <SubmitButton pendingText="Creating account…">
            Create Account
          </SubmitButton>
        </form>

        <p className="mt-6 font-data text-[11px] uppercase tracking-[0.14em] text-dim">
          Already have an account?{" "}
          <Link href="/login" className="text-ink underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </PageTransition>
  );
}
