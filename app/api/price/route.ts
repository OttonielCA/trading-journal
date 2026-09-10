import { NextRequest, NextResponse } from "next/server";
import { fetchPrice } from "@/lib/prices";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const symbol = req.nextUrl.searchParams.get("symbol");
  if (!symbol) {
    return NextResponse.json({ error: "symbol is required" }, { status: 400 });
  }

  const quote = await fetchPrice(symbol);
  if (!quote) {
    return NextResponse.json(
      { error: "No price source available for this symbol" },
      { status: 404 }
    );
  }

  return NextResponse.json({
    symbol: symbol.toUpperCase(),
    price: quote.price,
    source: quote.source,
    fetched_at: Math.floor(Date.now() / 1000),
  });
}
