import { NextResponse } from "next/server";
import { indexComparison, valueHistory } from "@/lib/analytics";
import { requireUserId } from "@/lib/auth";
import { HttpError, route } from "@/lib/http";
import { round2 } from "@/lib/market";
import { closedTrades } from "@/lib/portfolio";
import { prisma } from "@/lib/prisma";

/**
 * What the account was worth each day since the first trade, beside the same money in
 * the index, and the profit or loss locked in by each sale.
 */
export const GET = route(async (request) => {
  const userId = requireUserId(request);
  const [user, trades] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { virtualBalance: true, holdings: true } }),
    prisma.stockTransaction.findMany({
      where: { userId },
      orderBy: { timestamp: "asc" },
      select: { id: true, stockSymbol: true, type: true, quantity: true, price: true, timestamp: true },
    }),
  ]);
  if (!user) throw new HttpError(401, "Not authenticated");

  const plain = trades.map((trade) => ({ ...trade, price: Number(trade.price) }));
  const points = plain.length ? valueHistory(plain, user.holdings, Number(user.virtualBalance)) : [];
  const index = indexComparison(points);
  return NextResponse.json({
    points: points.map((point, i) => ({ time: point.time, value: round2(point.value), index: round2(index[i]) })),
    closed: closedTrades(plain),
  });
});
