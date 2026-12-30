import { redirect } from "next/navigation";
import { getStock } from "@/lib/market";

/** Old address of the trading page. Links to it may still be about. */
export default async function OldTradePage({ searchParams }: { searchParams: Promise<{ symbol?: string }> }) {
  const { symbol } = await searchParams;
  redirect(symbol && getStock(symbol) ? `/dashboard/stocks/${getStock(symbol)!.symbol}` : "/dashboard/stocks");
}
