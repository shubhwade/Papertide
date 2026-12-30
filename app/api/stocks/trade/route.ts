import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/lib/auth";
import { syncChallengesQuietly } from "@/lib/challenges";
import { HttpError, readBody, route } from "@/lib/http";
import { getQuote, round2 } from "@/lib/market";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  symbol: z.string("Choose a stock"),
  type: z.enum(["BUY", "SELL"], "Order type must be BUY or SELL"),
  quantity: z
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(1_000_000, "Quantity is too large"),
});

export const POST = route(async (request) => {
  const userId = requireUserId(request);
  const { symbol, type, quantity } = await readBody(request, schema);

  // Orders always fill at the server's price. A price from the client is ignored.
  const quote = getQuote(symbol);
  if (!quote) throw new HttpError(404, "Stock not found");
  const { symbol: stockSymbol, price } = quote;
  const total = round2(price * quantity);
  const key = { userId_stockSymbol: { userId, stockSymbol } };

  await prisma.$transaction(async (tx) => {
    // Each branch changes the user row first. That makes a user's simultaneous
    // orders run one after another, so they can't spend the same cash twice.
    if (type === "BUY") {
      const { count } = await tx.user.updateMany({
        where: { id: userId, virtualBalance: { gte: total } },
        data: { virtualBalance: { decrement: total } },
      });
      if (count === 0) throw new HttpError(400, "Insufficient balance");

      const held = await tx.holding.findUnique({ where: key });
      const heldCost = held ? Number(held.avgPrice) * held.quantity : 0;
      const avgPrice = (heldCost + total) / ((held?.quantity ?? 0) + quantity);
      await tx.holding.upsert({
        where: key,
        create: { userId, stockSymbol, quantity, avgPrice },
        update: { quantity: { increment: quantity }, avgPrice },
      });
    } else {
      await tx.user.updateMany({ where: { id: userId }, data: { virtualBalance: { increment: total } } });
      const { count } = await tx.holding.updateMany({
        where: { userId, stockSymbol, quantity: { gte: quantity } },
        data: { quantity: { decrement: quantity } },
      });
      // Throwing cancels the whole transaction, including the cash added above.
      if (count === 0) throw new HttpError(400, "Insufficient holdings");
      await tx.holding.deleteMany({ where: { userId, stockSymbol, quantity: 0 } });
    }
    await tx.stockTransaction.create({ data: { userId, stockSymbol, price, quantity, type } });
  });

  await syncChallengesQuietly(userId);
  return NextResponse.json({ success: true, symbol: stockSymbol, type, quantity, price, total });
});
