import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { syncChallengesQuietly } from "@/lib/challenges";
import { route } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const GET = route(async (request) => {
  const userId = getUserId(request);
  // Prices move on their own, so Profit Maker can be reached without a trade.
  if (userId) await syncChallengesQuietly(userId);

  const [challenges, progress] = await Promise.all([
    prisma.challenge.findMany({ orderBy: [{ difficulty: "asc" }, { rewardPoints: "asc" }] }),
    userId ? prisma.challengeProgress.findMany({ where: { userId } }) : [],
  ]);

  return NextResponse.json(
    challenges.map((challenge) => ({
      ...challenge,
      userProgress: progress.find((row) => row.challengeId === challenge.id) ?? null,
    }))
  );
});
