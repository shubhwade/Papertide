import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { HttpError, route } from "@/lib/http";
import { STARTING_BALANCE, valuePortfolio } from "@/lib/portfolio";
import { prisma } from "@/lib/prisma";

export const GET = route(async (request) => {
  const userId = requireUserId(request);
  const [user, transactions, lessonsCompleted, challengesCompleted] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        totalPoints: true,
        virtualBalance: true,
        createdAt: true,
        holdings: { orderBy: { stockSymbol: "asc" } },
      },
    }),
    prisma.stockTransaction.findMany({ where: { userId }, orderBy: { timestamp: "desc" }, take: 10 }),
    prisma.completedLesson.count({ where: { userId } }),
    prisma.challengeProgress.count({ where: { userId, status: "COMPLETED" } }),
  ]);
  if (!user) throw new HttpError(404, "User not found");

  const { holdings, ...portfolio } = valuePortfolio(user.virtualBalance, user.holdings);

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      totalPoints: user.totalPoints,
      memberSince: user.createdAt.toISOString(),
    },
    portfolio: { startingBalance: STARTING_BALANCE, ...portfolio, holdingsCount: holdings.length },
    holdings,
    recentTransactions: transactions.map((tx) => ({
      id: tx.id,
      symbol: tx.stockSymbol,
      type: tx.type,
      quantity: tx.quantity,
      price: Number(tx.price),
      total: Number(tx.price) * tx.quantity,
      timestamp: tx.timestamp.toISOString(),
    })),
    stats: { lessonsCompleted, challengesCompleted },
  });
});
