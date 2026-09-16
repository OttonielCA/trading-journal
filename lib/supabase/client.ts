import { createBrowserClient } from "@supabase/ssr";
import { supabaseCookieOptions } from "@/lib/supabase/cookie-options";

let browserClient: ReturnType<typeof createBrowserClient> | null = null;

/**
 * Browser Supabase client, backed by the same cookies the server reads.
 *
 * Nothing on the client used to touch the session, so tokens were only ever
 * refreshed by `proxy.ts` on a full page load. Instantiating this client turns
 * on `autoRefreshToken`, which refreshes the access token (and rewrites the
 * session cookies) ahead of expiry while the app is open. That keeps the
 * refresh token rotating during normal use, so the session survives long gaps
 * between visits instead of expiring server-side.
 */
export function createSupabaseBrowserClient() {
  if (browserClient) return browserClient;
  browserClient = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: supabaseCookieOptions,
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        // Sessions are established server-side (PKCE code exchange in
        // /auth/callback), so there's no token in the URL to detect.
        detectSessionInUrl: false,
      },
    }
  );
  return browserClient;
}
