import { NextResponse } from "next/server";
import { z } from "zod";
import { cached } from "@/lib/cache";
import { HttpError, route } from "@/lib/http";
import { valuePortfolio } from "@/lib/portfolio";
import { prisma } from "@/lib/prisma";

const TOP = 10;
const CACHE_MS = 30_000;
const typeSchema = z.enum(["portfolio", "points", "challenges"]);

type Row = { id: number; name: string | null; score: number };

// Portfolio values change every second, so they are worked out here, not stored.
async function byPortfolio(): Promise<Row[]> {
  const users = await prisma.user.findMany({
    where: { stockTransactions: { some: {} } },
    select: { id: true, name: true, virtualBalance: true, holdings: true },
  });
  return users
    .map(({ id, name, virtualBalance, holdings }) => ({
      id,
      name,
      score: valuePortfolio(virtualBalance, holdings).totalValue,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP);
}

async function byPoints(): Promise<Row[]> {
  const users = await prisma.user.findMany({
    where: { totalPoints: { gt: 0 } },
    orderBy: [{ totalPoints: "desc" }, { id: "asc" }],
    take: TOP,
    select: { id: true, name: true, totalPoints: true },
  });
  return users.map(({ id, name, totalPoints }) => ({ id, name, score: totalPoints }));
}

async function byChallenges(): Promise<Row[]> {
  const groups = await prisma.challengeProgress.groupBy({
    by: ["userId"],
    where: { status: "COMPLETED" },
    _count: { _all: true },
    orderBy: [{ _count: { userId: "desc" } }, { userId: "asc" }],
    take: TOP,
  });
  const users = await prisma.user.findMany({
    where: { id: { in: groups.map((group) => group.userId) } },
    select: { id: true, name: true },
  });
  return groups.map((group) => ({
    id: group.userId,
    name: users.find((user) => user.id === group.userId)?.name ?? null,
    score: group._count._all,
  }));
}

const loaders = { portfolio: byPortfolio, points: byPoints, challenges: byChallenges };

export const GET = route(async (request) => {
  const type = typeSchema.safeParse(new URL(request.url).searchParams.get("type") ?? "portfolio");
  if (!type.success) throw new HttpError(400, "Unknown leaderboard");

  const rows = await cached(`leaderboard:${type.data}`, CACHE_MS, loaders[type.data]);
  // This endpoint is public, so it must never include email addresses.
  return NextResponse.json(
    rows.map(({ id, name, score }, index) => ({ rank: index + 1, id, name: name || `Learner ${id}`, score }))
  );
});
