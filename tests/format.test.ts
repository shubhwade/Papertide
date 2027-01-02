import { test } from "node:test";
import assert from "node:assert/strict";
import { formatAxisINR, formatChange, formatPercent, formatShortINR } from "@/lib/format";

test("short amounts move to the next unit instead of reading 100 lakh", () => {
  assert.equal(formatShortINR(99_999), "₹99,999");
  assert.equal(formatShortINR(1_250_000), "₹12.5 lakh");
  assert.equal(formatShortINR(9_990_000), "₹99.9 lakh");
  assert.equal(formatShortINR(9_996_000), "₹1 crore");
  assert.equal(formatShortINR(32_000_000), "₹3.2 crore");
  assert.equal(formatAxisINR(9_999_900), "₹1Cr");
  assert.equal(formatAxisINR(9_950_000), "₹99.5L");
});

test("losses have a minus sign before the rupee sign", () => {
  assert.equal(formatShortINR(-310_000), "−₹3.1 lakh");
  assert.equal(formatShortINR(-500), "−₹500");
  assert.equal(formatShortINR(-0.2), "₹0");
  assert.equal(formatAxisINR(-200_000), "−₹2L");
  assert.equal(formatAxisINR(-1500), "−₹1,500");
});

test("a change that rounds to zero has no sign", () => {
  assert.equal(formatChange(0.0004), "0.0%");
  assert.equal(formatChange(-0.0004), "0.0%");
  assert.equal(formatPercent(-0.004, 0), "0%");
  assert.equal(formatChange(0.0123), "+1.2%");
  assert.equal(formatChange(-0.0123), "−1.2%");
});
