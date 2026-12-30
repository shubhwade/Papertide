import { NextResponse } from "next/server";
import { HttpError, route } from "@/lib/http";
import { getAllQuotes, getQuote } from "@/lib/market";

// ?symbol=TCS returns one simulated quote. With no symbol, returns them all.
export const GET = route(async (request) => {
  const symbol = new URL(request.url).searchParams.get("symbol");
  if (!symbol) return NextResponse.json({ stocks: getAllQuotes() });
  const quote = getQuote(symbol);
  if (!quote) throw new HttpError(404, "Stock not found. Try RELIANCE, TCS or INFY.");
  return NextResponse.json(quote);
});
