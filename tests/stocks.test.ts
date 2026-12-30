import { mock, test } from "node:test";
import assert from "node:assert/strict";
import { formatCurrency, formatVolume, getAllStockPrices, getStockInfo, getStockPrice, searchStocks } from "@/lib/stocks";

test("simulated prices stay within 0.2% of the base price and inside the day's range", () => {
  mock.timers.enable({ apis: ["Date"], now: 1_700_000_000_000 });
  try {
    for (let second = 0; second < 500; second++) {
      for (const quote of getAllStockPrices()) {
        const base = getStockInfo(quote.symbol)!.basePrice;
        assert.ok(Math.abs(quote.price - base) <= base * 0.002 + 0.01, `${quote.symbol}: ${quote.price}`);
        assert.ok(quote.low <= quote.price && quote.price <= quote.high);
        assert.ok(quote.low <= quote.open && quote.open <= quote.high);
      }
      mock.timers.tick(1000);
    }
  } finally {
    mock.timers.reset();
  }
});

test("a price holds for one second, then moves", () => {
  mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  try {
    const first = getStockPrice("TCS")!;
    mock.timers.tick(999);
    assert.equal(getStockPrice("tcs"), first);
    mock.timers.tick(1);
    assert.notEqual(getStockPrice("TCS")!.price, first.price);
  } finally {
    mock.timers.reset();
  }
});

test("search matches the symbol or the company name in any case", () => {
  assert.deepEqual(searchStocks("infosys").map((s) => s.symbol), ["INFY"]);
  assert.deepEqual(searchStocks("sbin").map((s) => s.symbol), ["SBIN"]);
  assert.deepEqual(searchStocks("no such company"), []);
  assert.equal(getStockPrice("NOPE"), null);
});

test("money and volumes use Indian grouping", () => {
  assert.equal(formatCurrency(100000), "₹1,00,000.00");
  assert.equal(formatVolume(25_000_000), "2.50 Cr");
  assert.equal(formatVolume(250_000), "2.50 L");
  assert.equal(formatVolume(2_500), "2.5 K");
  assert.equal(formatVolume(250), "250");
});
