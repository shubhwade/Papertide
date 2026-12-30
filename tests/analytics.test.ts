import { test } from "node:test";
import assert from "node:assert/strict";
import {
  correlation, correlationMatrix, indexComparison, maxDrawdown, movingAverage, portfolioRisk, positionSize, quantile, rsi, stressLoss,
  valueAtRisk, valueHistory,
} from "@/lib/analytics";
import { deliveryCharges } from "@/lib/costs";
import { DAY, priceAt } from "@/lib/market";
import { closedTrades } from "@/lib/portfolio";

const NOW = Date.UTC(2026, 11, 30, 12);
const near = (a: number, b: number, gap = 1e-9) => assert.ok(Math.abs(a - b) <= gap, `${a} is not ${b}`);

test("statistics match results worked out by hand", () => {
  near(correlation([1, 2, 3], [2, 4, 6]), 1);
  near(correlation([1, 2, 3], [3, 2, 1]), -1);
  assert.equal(quantile([4, 1, 3, 2], 0.5), 2.5);
  assert.deepEqual(movingAverage([1, 2, 3, 4], 2), [null, 1.5, 2.5, 3.5]);
  const fall = maxDrawdown([100, 120, 60, 90, 130]);
  near(fall.depth, -0.5);
  assert.deepEqual([fall.peak, fall.trough], [1, 2]);
});

test("the relative strength index is 100 when prices only rise and 0 when they only fall", () => {
  const up = Array.from({ length: 20 }, (_, i) => 100 + i);
  assert.equal(rsi(up).at(-1), 100);
  near(rsi([...up].reverse()).at(-1)!, 0);
  assert.equal(rsi(up)[13], null);
});

test("value at risk is the loss passed on the worst 5% of days", () => {
  const returns = Array.from({ length: 101 }, (_, i) => (i - 50) / 1000);
  const { var: loss, shortfall } = valueAtRisk(returns);
  near(loss, 0.045);
  near(shortfall, 0.0475);
});

test("shares of risk add up to the whole, and cash makes an account calmer", () => {
  const stocks = [{ symbol: "TCS", value: 30_000 }, { symbol: "TATASTEEL", value: 20_000 }, { symbol: "ITC", value: 10_000 }];
  const risk = portfolioRisk(stocks, 40_000, NOW)!;
  near(risk.parts.reduce((sum, part) => sum + part.riskShare, 0), 1);
  near(risk.parts.reduce((sum, part) => sum + part.weight, 0), 1);
  near(risk.volatility, risk.stockVolatility * 0.6);
  assert.ok(risk.diversification > 0);
  assert.ok(stressLoss(risk, -0.2) < 0);
  assert.equal(portfolioRisk([], 1000, NOW), null);
});

test("a stock matches itself perfectly and the matrix is symmetric", () => {
  const [[self, one], [other]] = correlationMatrix(["TCS", "INFY"], NOW);
  assert.equal(self, 1);
  near(one, other);
});

test("the value history starts with the opening money and ends at today's value", () => {
  const at = NOW - 10 * DAY;
  const price = priceAt("TCS", at)!;
  const trades = [{ stockSymbol: "TCS", type: "BUY" as const, quantity: 5, price, timestamp: new Date(at) }];
  const cash = 100_000 - 5 * price;
  const points = valueHistory(trades, [{ stockSymbol: "TCS", quantity: 5 }], cash, NOW);
  near(points[0].value, 100_000, 0.01);
  near(points.at(-1)!.value, cash + 5 * priceAt("TCS", NOW)!, 0.01);
  near(indexComparison(points, NOW)[0], points[0].value, 0.01);
});

test("a sale locks in the profit over the average cost at that moment", () => {
  const trade = (id: number, type: "BUY" | "SELL", quantity: number, price: number) => ({ id, stockSymbol: "TCS", type, quantity, price, timestamp: new Date(id * 1000) });
  const closed = closedTrades([trade(1, "BUY", 10, 100), trade(2, "BUY", 10, 200), trade(3, "SELL", 5, 180), trade(4, "BUY", 5, 50), trade(5, "SELL", 20, 100)]);
  assert.deepEqual(closed.map((c) => c.profit), [150, -500]);
});

test("position size respects both the risk limit and the cash", () => {
  assert.equal(positionSize(100_000, 100_000, 500, 450, 0.01), 20);
  assert.equal(positionSize(100_000, 2_000, 500, 450, 0.01), 4);
  assert.equal(positionSize(100_000, 100_000, 500, 500, 0.01), 0);
});

test("real-life charges are counted on the right side of the trade", () => {
  near(deliveryCharges(100_000, "BUY").stamp, 15);
  assert.equal(deliveryCharges(100_000, "BUY").depository, 0);
  assert.equal(deliveryCharges(100_000, "SELL").stamp, 0);
  near(deliveryCharges(100_000, "SELL").tax, 100);
});
