import { addUser, db, get, resetDb } from "./support/fake-db";
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { GET as listChallenges } from "@/app/api/challenges/route";
import { challengeProgress, syncChallenges, type ChallengeStats } from "@/lib/challenges";

beforeEach(resetDb);

const none: ChallengeStats = {
  trades: 0,
  stocksHeld: 0,
  lessonsCompleted: 0,
  beginnerQuizzesPassed: 0,
  beginnerQuizzes: 3,
  growthPercent: 0,
};
const addChallenge = (title: string, rewardPoints: number) => db.challenge.create({ data: { title, rewardPoints } });

test("each challenge is complete exactly when its goal is met", () => {
  const cases: [string, Partial<ChallengeStats>, Partial<ChallengeStats>][] = [
    ["First Trade", { trades: 0 }, { trades: 1 }],
    ["Portfolio Builder", { stocksHeld: 4 }, { stocksHeld: 5 }],
    ["Consistent Investor", { trades: 9 }, { trades: 10 }],
    ["Knowledge Seeker", { lessonsCompleted: 4 }, { lessonsCompleted: 5 }],
    ["Quiz Master", { beginnerQuizzesPassed: 2 }, { beginnerQuizzesPassed: 3 }],
    ["Profit Maker", { growthPercent: 9.99 }, { growthPercent: 10 }],
  ];
  for (const [title, before, after] of cases) {
    assert.ok(challengeProgress(title, { ...none, ...before }) < 100, title);
    assert.equal(challengeProgress(title, { ...none, ...after }), 100, title);
  }
  assert.equal(challengeProgress("Profit Maker", { ...none, growthPercent: -20 }), 0);
  assert.equal(challengeProgress("Quiz Master", { ...none, beginnerQuizzes: 0 }), 0);
});

test("the reward is paid once, even when the user drops below the goal and returns", async () => {
  const user = await addUser();
  await addChallenge("Portfolio Builder", 100);
  const hold = (stockSymbol: string) => db.holding.create({ data: { userId: user.id, stockSymbol, quantity: 1, avgPrice: 1 } });

  await hold("TCS");
  await hold("INFY");
  await syncChallenges(user.id);
  assert.equal(db.challengeProgress.rows[0].status, "IN_PROGRESS");
  assert.equal(db.challengeProgress.rows[0].progress, 40);
  assert.equal(db.user.rows[0].totalPoints, 0);

  for (const symbol of ["SBIN", "ITC", "LT"]) await hold(symbol);
  await syncChallenges(user.id);
  assert.equal(db.user.rows[0].totalPoints, 100);

  await db.holding.deleteMany({ where: { stockSymbol: "LT" } });
  await syncChallenges(user.id);
  await hold("LT");
  await syncChallenges(user.id);
  assert.equal(db.challengeProgress.rows[0].status, "COMPLETED");
  assert.equal(db.user.rows[0].totalPoints, 100);
});

test("passing the same quiz repeatedly does not complete Quiz Master", async () => {
  const user = await addUser();
  await addChallenge("Quiz Master", 200);
  for (let i = 0; i < 3; i++) await db.quiz.create({ data: { title: `Quiz ${i}` } });
  for (let i = 0; i < 3; i++) await db.quizAttempt.create({ data: { userId: user.id, quizId: 1, passed: true } });

  await syncChallenges(user.id);
  assert.equal(db.challengeProgress.rows[0].progress, 33);
});

test("opening the list pays for profit made while the user was away", async () => {
  const user = await addUser({ virtualBalance: 110000 });
  await addChallenge("Profit Maker", 300);

  const [challenge] = await (await listChallenges(get("/api/challenges", user.id))).json();
  assert.equal(challenge.userProgress.status, "COMPLETED");
  assert.equal(db.user.rows[0].totalPoints, 300);
});
