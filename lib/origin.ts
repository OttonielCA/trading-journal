import { headers } from "next/headers";

/**
 * Absolute origin for the current request, honoring reverse-proxy headers
 * (Vercel sets x-forwarded-host/proto). Used to build the email-confirmation
 * redirect URL for signup.
 */
export async function getOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https");
  return `${proto}://${host}`;
}
