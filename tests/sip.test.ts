import { addUser, db, post, resetDb } from "./support/fake-db";
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { POST as simulate } from "@/app/api/sip/simulate/route";

beforeEach(resetDb);

test("a SIP grows with monthly compounding", async () => {
  const user = await addUser();
  const plan = { fundName: "Index Fund", sipAmount: 1000, durationMonths: 12, expectedReturn: 12 };
  const result = await (await simulate(post(plan, user.id))).json();

  // 1% a month for 12 months: 1000 * (1.01^12 - 1) / 0.01
  assert.ok(Math.abs(result.fv - 12682.5) < 0.01, `got ${result.fv}`);
  assert.equal(result.totalInvested, 12000);
  assert.ok(Math.abs(result.profit - 682.5) < 0.01);

  // Adding each month by hand must give the same series.
  let balance = 0;
  assert.equal(result.series.length, 12);
  for (const { value } of result.series) {
    balance = balance * 1.01 + 1000;
    assert.ok(Math.abs(value - balance) < 0.01);
  }
  assert.equal(db.sIPSimulation.rows[0].userId, user.id);
});

test("incomplete or signed-out requests save nothing", async () => {
  const user = await addUser();
  assert.equal((await simulate(post({ fundName: "Index Fund" }, user.id))).status, 400);
  assert.equal((await simulate(post({ fundName: "Index Fund" }))).status, 401);
  assert.equal(db.sIPSimulation.rows.length, 0);
});
