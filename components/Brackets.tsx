import type { ReactNode } from "react";

/**
 * The bracket motif used around brand/heading text (`[chrt]`, `[signup]`). The
 * `[` / `]` are the Instrument Serif glyphs at 1.12em in `--dim`, exactly as on
 * the signup heading, so every bracketed lockup on the app matches. Brackets are
 * `aria-hidden` so assistive tech reads just the word.
 */
export function BracketText({ children }: { children: ReactNode }) {
  return (
    <>
      <span aria-hidden className="text-dim text-[1.12em]">[</span>
      {children}
      <span aria-hidden className="text-dim text-[1.12em]">]</span>
    </>
  );
}
