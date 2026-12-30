import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { route } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const MAX = 100;

export const GET = route(async (request) => {
  const userId = requireUserId(request);
  const limit = Number(new URL(request.url).searchParams.get("limit") ?? 50);
  const transactions = await prisma.stockTransaction.findMany({
    where: { userId },
    orderBy: { timestamp: "desc" },
    take: Number.isInteger(limit) && limit > 0 ? Math.min(limit, MAX) : 50,
    select: { id: true, stockSymbol: true, type: true, quantity: true, price: true, timestamp: true },
  });
  return NextResponse.json(transactions.map((tx) => ({ ...tx, price: Number(tx.price) })));
});
