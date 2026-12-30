import { addUser, db, post, resetDb } from "./support/fake-db";
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { POST as simulate } from "@/app/api/sip/simulate/route";
import { sipFutureValue, simulateSip } from "@/lib/sip";

beforeEach(resetDb);

const plan = { fundName: "Index Fund", sipAmount: 1000, durationMonths: 12, expectedReturn: 12 };

test("a SIP grows with monthly compounding", () => {
  const { series, fv, totalInvested, profit } = simulateSip(1000, 12, 12);
  // Worked out month by month: pay in at the start, then earn 1%.
  let balance = 0;
  assert.equal(series.length, 12);
  for (const { value } of series) {
    balance = (balance + 1000) * 1.01;
    assert.ok(Math.abs(value - balance) < 0.01);
  }
  assert.ok(Math.abs(fv - 12809.33) < 0.01, `got ${fv}`);
  assert.equal(totalInvested, 12000);
  assert.equal(profit, fv - 12000);
});

test("with no return a SIP is worth what was paid in", () => {
  assert.equal(sipFutureValue(500, 24, 0), 12000);
});

test("a saved projection returns the same numbers", async () => {
  const user = await addUser();
  const body = await (await simulate(post(plan, user.id))).json();
  assert.ok(Math.abs(body.fv - 12809.33) < 0.01);
  assert.equal(db.sIPSimulation.rows[0].userId, user.id);
});

test("incomplete, oversized or signed-out requests save nothing", async () => {
  const user = await addUser();
  for (const change of [
    { fundName: " " },
    { sipAmount: -5 },
    { sipAmount: "1000" },
    { durationMonths: 1.5 },
    { durationMonths: 1_000_000_000 },
    { expectedReturn: 5000 },
  ]) {
    assert.equal((await simulate(post({ ...plan, ...change }, user.id))).status, 400, JSON.stringify(change));
  }
  assert.equal((await simulate(post(plan))).status, 401);
  assert.equal(db.sIPSimulation.rows.length, 0);
});
