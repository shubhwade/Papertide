import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { route } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const GET = route(async (request) => {
  const holdings = await prisma.holding.findMany({
    where: { userId: requireUserId(request) },
    orderBy: { stockSymbol: "asc" },
    select: { stockSymbol: true, quantity: true, avgPrice: true },
  });
  return NextResponse.json(holdings.map((holding) => ({ ...holding, avgPrice: Number(holding.avgPrice) })));
});
