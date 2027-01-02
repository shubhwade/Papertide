import { addUser, db, post, resetDb } from "./support/fake-db";
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { POST as simulate } from "@/app/api/sip/simulate/route";
import { sipFutureValue, simulateSip, smoothValue } from "@/lib/sip";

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

test("the smooth-line answer includes opening money and inflation", () => {
  const plan = { start: 100_000, monthly: 1000, months: 12, annualReturn: 12 };
  // ₹1,00,000 at 1% a month for a year is 1,12,682.50, and the payments grow to 12,809.33.
  assert.ok(Math.abs(smoothValue(plan) - 125_491.83) < 0.01, `got ${smoothValue(plan)}`);
  assert.ok(Math.abs(smoothValue({ ...plan, inflation: 6 }) - 125_491.83 / 1.06) < 0.01);
  assert.equal(smoothValue({ ...plan, start: 0 }), sipFutureValue(1000, 12, 12));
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
