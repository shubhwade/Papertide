import { test } from "node:test";
import assert from "node:assert/strict";
import { getAllQuotes, getQuote, getHistory, getIndexHistory, getStock, STOCKS } from "@/lib/market";
import { correlation, returnsOf } from "@/lib/analytics";
import { valueHolding, valuePortfolio } from "@/lib/portfolio";

const NOW = Date.UTC(2026, 11, 30, 12);
const DAY = 86_400_000;

test("the same stock and time always give the same price, so browser and server agree", () => {
  assert.deepEqual(getQuote("TCS", NOW), getQuote("tcs", NOW));
  assert.equal(getQuote("NOPE", NOW), null);
});

test("over a year prices move enough to win or lose 10%, and stay above zero", () => {
  for (const stock of STOCKS) {
    const prices = getHistory(stock.symbol, 366, NOW).map((close) => close.price);
    assert.ok(Math.min(...prices) > 0 && prices.every(Number.isFinite), stock.symbol);
    assert.ok(Math.max(...prices) / Math.min(...prices) > 1.1, `${stock.symbol} barely moves`);
  }
});

test("stocks move with the market, and with their own sector most of all", () => {
  const moves = (symbol: string) => returnsOf(getHistory(symbol, 730, NOW).map((close) => close.price));
  const index = returnsOf(getIndexHistory(730, NOW).map((close) => close.price));
  for (const { symbol } of STOCKS) assert.ok(correlation(moves(symbol), index) > 0.2, symbol);
  assert.ok(correlation(moves("HDFCBANK"), moves("ICICIBANK")) > correlation(moves("HDFCBANK"), moves("TCS")));
});

test("a price moves within a minute, and never jumps", () => {
  for (const { symbol } of STOCKS) {
    const prices = Array.from({ length: 61 }, (_, second) => getQuote(symbol, NOW + second * 1000)!.price);
    assert.ok(new Set(prices).size > 5, `${symbol} is stuck`);
    for (let i = 1; i < prices.length; i++) assert.ok(Math.abs(prices[i] / prices[i - 1] - 1) < 0.002, symbol);
  }
});

test("the day's change is measured from midnight in India", () => {
  const midnightIST = Date.UTC(2026, 11, 29, 18, 30);
  assert.equal(getQuote("INFY", midnightIST)!.change, 0);
  const { open, price, change } = getQuote("INFY", NOW)!;
  assert.equal(open, getQuote("INFY", midnightIST)!.price);
  assert.ok(Math.abs(price - open - change) < 0.01);
});

test("every stock is listed once", () => {
  assert.equal(new Set(STOCKS.map((stock) => stock.symbol)).size, STOCKS.length);
  assert.equal(getAllQuotes(NOW).length, STOCKS.length);
  assert.equal(getStock("RELIANCE")?.name, "Reliance Industries");
});

test("a holding's profit is its value now minus what it cost", () => {
  const price = getQuote("TCS", NOW)!.price;
  const holding = valueHolding({ stockSymbol: "TCS", quantity: 10, avgPrice: price / 1.25 }, NOW);
  assert.ok(Math.abs(holding.pnlPercent - 25) < 0.01);
  assert.ok(Math.abs(holding.pnl - price * 2) < 0.02);
});

test("portfolio profit counts cash and holdings against the starting ₹1,00,000", () => {
  const price = getQuote("TCS", NOW)!.price;
  const portfolio = valuePortfolio("90000", [{ stockSymbol: "TCS", quantity: 2, avgPrice: 5000 }], NOW);
  assert.equal(portfolio.totalValue, Math.round((90000 + price * 2) * 100) / 100);
  assert.ok(Math.abs(portfolio.pnl - (price * 2 - 10000)) < 0.01);
  // A stock that has left the simulator keeps its cost, so it shows no profit.
  assert.equal(valueHolding({ stockSymbol: "GONE", quantity: 1, avgPrice: 50 }, NOW).pnl, 0);
});
