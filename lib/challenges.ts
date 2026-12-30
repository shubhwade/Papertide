import { prisma } from "./prisma";
import { valuePortfolio } from "./portfolio";

export type ChallengeStats = {
  trades: number;
  stocksHeld: number;
  lessonsCompleted: number;
  beginnerQuizzesPassed: number;
  beginnerQuizzes: number;
  growthPercent: number;
};

const percentOf = (done: number, goal: number) =>
  goal > 0 ? Math.floor(Math.min(Math.max((done / goal) * 100, 0), 100)) : 0;

// Keyed by the titles in prisma/seed.ts.
const RULES: Record<string, (stats: ChallengeStats) => number> = {
  "First Trade": (s) => percentOf(s.trades, 1),
  "Portfolio Builder": (s) => percentOf(s.stocksHeld, 5),
  "Consistent Investor": (s) => percentOf(s.trades, 10),
  "Knowledge Seeker": (s) => percentOf(s.lessonsCompleted, 5),
  "Quiz Master": (s) => percentOf(s.beginnerQuizzesPassed, s.beginnerQuizzes),
  "Profit Maker": (s) => percentOf(s.growthPercent, 10),
};

/** Progress towards a challenge from 0 to 100. */
export function challengeProgress(title: string, stats: ChallengeStats): number {
  return RULES[title]?.(stats) ?? 0;
}

async function loadStats(userId: number): Promise<ChallengeStats | null> {
  const [user, trades, lessonsCompleted, beginnerQuizzes, passed] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { virtualBalance: true, holdings: true },
    }),
    prisma.stockTransaction.count({ where: { userId } }),
    prisma.completedLesson.count({ where: { userId } }),
    prisma.quiz.findMany({ where: { category: "BEGINNER" }, select: { id: true } }),
    prisma.quizAttempt.findMany({ where: { userId, passed: true }, select: { quizId: true } }),
  ]);
  if (!user) return null;
  const passedIds = new Set(passed.map((attempt) => attempt.quizId));
  return {
    trades,
    lessonsCompleted,
    stocksHeld: user.holdings.length,
    beginnerQuizzes: beginnerQuizzes.length,
    beginnerQuizzesPassed: beginnerQuizzes.filter((quiz) => passedIds.has(quiz.id)).length,
    growthPercent: valuePortfolio(user.virtualBalance, user.holdings).pnlPercent,
  };
}

/**
 * Brings the user's challenges up to date and pays the reward for any that are
 * newly complete. A completed challenge stays completed and never pays twice.
 */
export async function syncChallenges(userId: number): Promise<void> {
  const [stats, challenges, rows] = await Promise.all([
    loadStats(userId),
    prisma.challenge.findMany(),
    prisma.challengeProgress.findMany({ where: { userId } }),
  ]);
  if (!stats) return;

  for (const challenge of challenges) {
    const progress = challengeProgress(challenge.title, stats);
    const row = rows.find((r) => r.challengeId === challenge.id);
    if (row ? row.status === "COMPLETED" || row.progress === progress : progress === 0) continue;

    const key = { userId, challengeId: challenge.id };
    await prisma.$transaction(async (tx) => {
      await tx.challengeProgress.upsert({
        where: { userId_challengeId: key },
        create: { ...key, status: "IN_PROGRESS", startedAt: new Date() },
        update: {},
      });
      if (progress < 100) {
        await tx.challengeProgress.updateMany({
          where: { ...key, status: { not: "COMPLETED" } },
          data: { progress, status: "IN_PROGRESS" },
        });
        return;
      }
      // Only one of several simultaneous requests can match this row, so only one pays.
      const { count } = await tx.challengeProgress.updateMany({
        where: { ...key, status: { not: "COMPLETED" } },
        data: { progress: 100, status: "COMPLETED", completedAt: new Date() },
      });
      if (count === 1) {
        await tx.user.update({
          where: { id: userId },
          data: { totalPoints: { increment: challenge.rewardPoints } },
        });
      }
    });
  }
}

/** Like syncChallenges, for use after an action that has already succeeded. */
export async function syncChallengesQuietly(userId: number): Promise<void> {
  try {
    await syncChallenges(userId);
  } catch (error) {
    // The Challenges page runs the sync again, so nothing is lost.
    console.error("Could not update challenges:", error);
  }
}
