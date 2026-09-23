<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Brand: chrt

- The name is **chrt** (lowercase; "chart" without the *a*). The logo/wordmark register is always lowercase — wordmark headings (`.wordmark`), app icons, and PWA/`<title>` names.
- The **wordmark** is `chrt` in **Instrument Serif** between the font's `[` and `]` glyphs (at 1.12em, `--dim`). Render it with `components/Wordmark.tsx`, and render any other bracketed heading (`[signup]`, …) with the shared `BracketText` from `components/Brackets.tsx` so every `[ ]` matches; don't hand-roll the brackets. The icon geometry is mirrored in `scripts/brand-icons.mjs`.
- In running text, use `Chrt` at the start of a sentence and `chrt` otherwise.
- Headers wrapped in the `[ ]` motif render lowercase, e.g. `[trades]`, `[analytics]`, `[chrt]`.
- Type: **Inter** for everything — display, headings, body, labels, data and instrument symbols. The semantic slots `--font-sans`, `--font-heading`, `--font-display` and `--font-data` all resolve to Inter; numbers use tabular figures (`.data`). The single exception is the wordmark, which uses Instrument Serif via the `--font-brand` slot. Self-hosted via `next/font/google` in `app/layout.tsx`.
- Colours come from the greyscale tokens in `app/globals.css` (`--page`, `--panel`, `--ink`, `--hair`, `--signal`); don't hardcode colours.
