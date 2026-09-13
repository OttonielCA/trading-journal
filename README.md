# chrt

Minimal friction trade logging built with Next.js.

## Features

- **Instant capture**: Homepage = trade entry form
- **Smart defaults**: Autofill from recent trades, optional fields collapsed by default
- **Supabase (Postgres) + auth**: Persistent cloud storage behind a login, with self-serve signup + email confirmation
- **Real-time stats**: Win rate, P&L, avg win/loss
- **Analytics**: Equity curve, drawdown, profit factor, expectancy, R-multiple distribution, daily P&L heatmap, and performance breakdowns by symbol/setup/session/emotion
- **Premium neutral UI**: Cool greyscale base, spec-sheet components, Helvetica Neue + Geist Mono typography

## Tech Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- Supabase (Postgres via `postgres`, Auth via `@supabase/ssr`)
- Server Actions

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Database

Trades live in Supabase (Postgres). See [SUPABASE_SETUP.md](SUPABASE_SETUP.md)
for the full setup + migration guide.

## Minimal Required Fields

Log a trade with just 4 fields:
1. Symbol (ticker)
2. Direction (Long/Short)
3. Entry price
4. Exit price (optional for open positions)

Position size, tags, and notes are optional — add them when you want detail.

## Friction Reduction

- **Quick entry mode**: Only essential fields visible by default
- **Autofill symbols**: Recent symbols appear in autocomplete
- **Calculated P&L**: Automatic when position size + exit price provided
- **One-click direction**: Toggle Long/Short buttons
- **Mobile responsive**: Works on desktop and phone
