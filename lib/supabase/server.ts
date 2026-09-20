import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseCookieOptions } from "@/lib/supabase/cookie-options";

/** Supabase client for Server Components / Server Actions (cookie session). */
export function createSupabaseServerClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: supabaseCookieOptions,
      cookies: {
        getAll: async () => (await cookies()).getAll(),
        setAll: async (cookiesToSet) => {
          try {
            const store = await cookies();
            for (const { name, value, options } of cookiesToSet) {
              store.set(name, value, options);
            }
          } catch {
            // Called from a Server Component render — safe to ignore since
            // proxy.ts refreshes sessions.
          }
        },
      },
    }
  );
}

/**
 * Throws unless a signed-in Supabase user is present. Use in Server Actions
 * and Server Components. Wrapped in React `cache()` so a layout and its page
 * (or several data helpers) share one auth round-trip per request.
 */
export const requireUser = cache(async () => {
  const {
    data: { user },
  } = await createSupabaseServerClient().auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return user;
});
