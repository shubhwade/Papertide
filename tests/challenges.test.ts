import { addUser, db, resetDb } from "./support/fake-db";
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { checkAndUpdateChallenges } from "@/lib/challenges";

beforeEach(resetDb);

const addChallenge = (title: string, rewardPoints: number) => db.challenge.create({ data: { title, rewardPoints } });
const addTrade = (userId: number) => db.stockTransaction.create({ data: { userId, type: "BUY" } });

test("the first trade completes First Trade and pays its reward only once", async () => {
  const user = await addUser();
  await addChallenge("First Trade", 50);
  await addTrade(user.id);

  await checkAndUpdateChallenges(user.id);
  await checkAndUpdateChallenges(user.id);

  assert.equal(db.challengeProgress.rows.length, 1);
  assert.equal(db.challengeProgress.rows[0].status, "COMPLETED");
  assert.equal(db.user.rows[0].totalPoints, 50);
});

test("a challenge moves from in progress to completed as the user gets there", async () => {
  const user = await addUser();
  await addChallenge("Portfolio Builder", 100);
  const hold = (stockSymbol: string) => db.holding.create({ data: { userId: user.id, stockSymbol, quantity: 1 } });

  await hold("TCS");
  await hold("INFY");
  await checkAndUpdateChallenges(user.id);
  assert.equal(db.challengeProgress.rows[0].status, "IN_PROGRESS");
  assert.equal(db.challengeProgress.rows[0].progress, 40);
  assert.equal(db.user.rows[0].totalPoints, 0);

  for (const symbol of ["SBIN", "ITC", "LT"]) await hold(symbol);
  await checkAndUpdateChallenges(user.id);
  assert.equal(db.challengeProgress.rows[0].status, "COMPLETED");
  assert.equal(db.challengeProgress.rows[0].progress, 100);
  assert.equal(db.user.rows[0].totalPoints, 100);
});

test("nothing is started while the user has made no progress", async () => {
  const user = await addUser({ portfolioValue: 90000 });
  await addChallenge("First Trade", 50);
  await addChallenge("Profit Maker", 300);

  await checkAndUpdateChallenges(user.id);

  assert.equal(db.challengeProgress.rows.length, 0);
});

test("a type limits the update to that challenge", async () => {
  const user = await addUser();
  await addChallenge("First Trade", 50);
  const consistent = await addChallenge("Consistent Investor", 150);
  await addTrade(user.id);

  await checkAndUpdateChallenges(user.id, "CONSISTENT_INVESTOR");

  assert.deepEqual(db.challengeProgress.rows.map((p) => p.challengeId), [consistent.id]);
  assert.equal(db.challengeProgress.rows[0].progress, 10);
});
