import type { CookieOptions } from "@supabase/ssr";

/**
 * Shared options for the Supabase session cookies.
 *
 * The library hard-codes a very long `maxAge`, so the browser keeps the
 * session cookies across restarts. We only pin the rest explicitly: `lax`
 * keeps the cookies on top-level navigations, and `secure` in production
 * stops them ever travelling over plain HTTP.
 */
export const supabaseCookieOptions: CookieOptions = {
  path: "/",
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};
