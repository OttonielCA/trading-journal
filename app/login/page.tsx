import { signIn } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="relative flex min-h-screen flex-col justify-between bg-page px-5 py-10 text-ink">
      <div className="flex items-center justify-between">
        <span className="spec-label">Trading Journal</span>
        <span className="spec-label">
          {new Date().getFullYear()} · Secure
        </span>
      </div>

      <div className="mx-auto w-full max-w-md">
        <h1 className="display-xl text-[15vw] leading-[0.85] sm:text-6xl">
          <span className="text-dim">[</span>TRADING
          <br />
          JOURNAL<span className="text-dim">]</span>
        </h1>
        <p className="mt-4 max-w-xs text-sm text-dim">
          Sign in to log trades and track performance.
        </p>

        {error && (
          <div className="mt-6 border border-loss px-4 py-3 font-mono text-xs uppercase tracking-[0.1em] text-loss">
            {error}
          </div>
        )}

        <form action={signIn} className="mt-8 space-y-4">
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
              autoComplete="current-password"
              className="field"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary min-h-12 w-full"
          >
            Sign In
          </button>
        </form>
      </div>

      <div className="mx-auto w-full max-w-md border-t border-hair pt-4">
        <span className="spec-label">
          Log trades · Track performance · Build discipline
        </span>
      </div>
    </div>
  );
}
