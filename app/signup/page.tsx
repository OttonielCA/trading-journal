import Link from "next/link";
import { signUp } from "@/app/login/actions";
import SubmitButton from "@/components/SubmitButton";
import ThemeToggle from "@/components/ThemeToggle";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="relative flex min-h-screen flex-col justify-between bg-page px-5 py-10 text-ink">
      <div className="flex items-center justify-between">
        <span className="spec-label">Trading Journal</span>
        <div className="flex items-center gap-3">
          <span className="spec-label">{new Date().getFullYear()} · Secure</span>
          <ThemeToggle />
        </div>
      </div>

      <div className="mx-auto w-full max-w-md">
        <h1 className="display-xl text-[15vw] leading-[0.85] sm:text-6xl">
          <span className="text-dim">[</span>CREATE
          <br />
          ACCOUNT<span className="text-dim">]</span>
        </h1>
        <p className="mt-4 max-w-xs text-sm text-dim">
          Open a journal. We&apos;ll email you a link to confirm your account.
        </p>

        {error && (
          <div className="mt-6 border border-loss px-4 py-3 font-mono text-xs uppercase tracking-[0.1em] text-loss">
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

        <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
          Already have an account?{" "}
          <Link href="/login" className="text-ink underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>

      <div className="mx-auto w-full max-w-md border-t border-hair pt-4">
        <span className="spec-label">
          Log trades · Track performance · Build discipline
        </span>
      </div>
    </div>
  );
}
