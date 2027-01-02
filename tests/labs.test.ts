import { test } from "node:test";
import assert from "node:assert/strict";
import { bondPrice, companyValue, crossoverTest, expectancy, impliedGrowth, normalCdf, optionValue, positionProfit, shareTax, tradeRuns, twoStockMixes } from "@/lib/labs";
import { chanceOf, chanceWith, monthlyFor, simulatePlan } from "@/lib/plan";
import { sipFutureValue } from "@/lib/sip";

const near = (a: number, b: number, gap = 1e-9) => assert.ok(Math.abs(a - b) <= gap, `${a} is not ${b}`);

test("a company that never grows is worth its cash flow divided by the discount rate", () => {
  const model = { cashFlow: 100, growth: 0, lastingGrowth: 0, discount: 0.1, years: 10, netDebt: 200, shares: 10 };
  const value = companyValue(model);
  near(value.business, 1000, 1e-6);
  near(value.perShare, 80, 1e-6);
  near(impliedGrowth(model, 80)!, 0, 1e-6);
  assert.equal(companyValue({ ...model, lastingGrowth: 0.1 }).valid, false);
});

test("a bond paying the market rate sells at face value, and duration predicts a small move", () => {
  const bond = { face: 1000, coupon: 0.07, years: 10, rate: 0.07 };
  const now = bondPrice(bond);
  near(now.price, 1000, 1e-6);
  const moved = bondPrice({ ...bond, rate: 0.0701 }).price;
  near(moved / now.price - 1, -now.modified * 0.0001, 1e-6);
});

test("option prices match the textbook example and put-call parity", () => {
  // Hull: S 42, K 40, r 10%, volatility 20%, six months. Call 4.76, put 0.81.
  const input = { spot: 42, strike: 40, days: 182.5, volatility: 0.2, rate: 0.1 };
  const call = optionValue({ kind: "call", ...input });
  const put = optionValue({ kind: "put", ...input });
  near(call.price, 4.76, 0.005);
  near(put.price, 0.81, 0.005);
  near(call.price - put.price, 42 - 40 * Math.exp(-0.05), 1e-6);
  near(call.delta - put.delta, 1, 1e-9);
  near(normalCdf(1.96), 0.975, 1e-4);
});

test("an option buyer loses no more than the premium", () => {
  const open = { spot: 1000, days: 30, volatility: 0.25, rate: 0.065 };
  const premium = optionValue({ kind: "call", strike: 1000, ...open }).price;
  near(positionProfit([{ kind: "call", side: 1, strike: 1000 }], 500, 0, open), -premium);
});

test("two stocks that move exactly opposite can cancel out, and in step they can't", () => {
  const a = { risk: 0.2, reward: 0.1 };
  near(twoStockMixes(a, a, -1).calmest.risk, 0, 1e-9);
  near(twoStockMixes(a, a, 1).mixOf(0.5).risk, 0.2, 1e-9);
});

test("the trading rule uses only averages known the day before", () => {
  const result = crossoverTest([10, 10, 20, 40], [null, 9, 21, 21], [null, 10, 20, 20], 0)!;
  // The signal turns on at the third close, so only the move from 20 to 40 is earned.
  near(result.rule, 1);
  near(result.hold, 3);
  assert.equal(result.trades, 1);
});

test("rules with an edge gain on average, and bigger bets halve the account more often", () => {
  near(expectancy(0.4, 1.5), 0);
  const small = tradeRuns({ winRate: 0.45, reward: 1.5, risk: 0.01, trades: 100 });
  const large = tradeRuns({ winRate: 0.45, reward: 1.5, risk: 0.2, trades: 100 });
  assert.ok(small.halved < 0.05 && large.halved > 0.9);
});

test("share tax uses both rates, the exemption and the cess, and losses are not taxed", () => {
  const sale = { buy: 600, sell: 1000, quantity: 500, exemptionUsed: 0 };
  near(shareTax({ ...sale, longTerm: false }).tax, 200_000 * 0.2 * 1.04, 1e-6);
  near(shareTax({ ...sale, longTerm: true }).tax, 75_000 * 0.125 * 1.04, 1e-6);
  assert.equal(shareTax({ ...sale, sell: 500, longTerm: false }).tax, 0);
});

const plan = { start: 0, monthly: 5000, stepUp: 0, years: 10, meanReturn: 0.12, volatility: 0, fee: 0, inflation: 0 };

test("with inflation, the money paid in is counted in today's rupees like the results", () => {
  const { paid } = simulatePlan({ ...plan, start: 10_000, years: 2, inflation: 0.06 });
  let expected = 10_000;
  for (let month = 0; month < 24; month++) expected += 5000 / 1.06 ** (month / 12);
  assert.ok(Math.abs(paid[2] - expected) < 0.01, `${paid[2]} is not ${expected}`);
  // Money that only keeps up with prices has not grown.
  const flat = simulatePlan({ ...plan, years: 20, meanReturn: 0.06, inflation: 0.06 });
  assert.ok(Math.abs(flat.p50[20] - flat.paid[20]) < 0.01);
  assert.equal(simulatePlan({ ...plan, years: 2 }).paid[2], 120_000);
});

test("without ups and downs every simulated plan ends at the calculator's answer", () => {
  const outcomes = simulatePlan(plan);
  // The calculator adds 1% a month, and the planner grows 12% over a whole year.
  const monthlyRate = (1.12 ** (1 / 12) - 1) * 12 * 100;
  near(outcomes.p10.at(-1)! / sipFutureValue(5000, 120, monthlyRate), 1, 1e-6);
  near(outcomes.p10.at(-1)!, outcomes.p90.at(-1)!, 0.01);
  assert.equal(outcomes.paid.at(-1), 600_000);
});

test("the chance of a goal agrees with the monthly amount suggested for it", () => {
  const outcomes = simulatePlan({ ...plan, start: 50_000, volatility: 0.16 });
  assert.ok(outcomes.p10.at(-1)! < outcomes.p50.at(-1)! && outcomes.p50.at(-1)! < outcomes.p90.at(-1)!);
  const goal = 1_200_000;
  near(chanceWith(outcomes, 50_000, 5000, goal), chanceOf(outcomes, goal), 0.002);
  const monthly = monthlyFor(outcomes, 50_000, goal, 0.8);
  assert.ok(chanceWith(outcomes, 50_000, monthly + 0.01, goal) >= 0.8);
  assert.ok(chanceWith(outcomes, 50_000, monthly * 0.95, goal) < 0.8);
});
