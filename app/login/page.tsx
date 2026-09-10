import { signIn } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-4 text-white">
      <div className="w-full max-w-sm">
        <h1 className="mb-2 text-2xl font-bold tracking-tight sm:text-4xl">
          [TRADING JOURNAL]
        </h1>
        <p className="mb-8 text-sm text-white/60">
          Sign in to access your journal.
        </p>

        {error && (
          <div className="mb-4 border border-[#fb7185]/50 px-4 py-3 text-sm text-[#fb7185]">
            {error}
          </div>
        )}

        <form action={signIn} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs uppercase tracking-wider text-white/60"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="min-h-12 w-full border border-white/20 bg-black px-4 text-white outline-none transition-colors placeholder:text-white/30 focus:border-white/60"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs uppercase tracking-wider text-white/60"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="min-h-12 w-full border border-white/20 bg-black px-4 text-white outline-none transition-colors placeholder:text-white/30 focus:border-white/60"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            className="brutalist-button min-h-12 w-full text-center"
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}
