import { BracketText } from "@/components/Brackets";

/**
 * The chrt brand wordmark: `chrt` in Instrument Serif between the shared
 * bracket glyphs (`components/Brackets.tsx`) — the same `[` / `]` used on every
 * bracketed heading, so the lockup stays consistent app-wide. Sized in `em`, so
 * it scales with whatever font-size the caller sets via `className`.
 */
export default function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`wordmark ${className}`}>
      <BracketText>chrt</BracketText>
    </span>
  );
}
