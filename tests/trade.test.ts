import { addUser, db, post, resetDb } from "./support/fake-db";
import { beforeEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import { POST as trade } from "@/app/api/stocks/trade/route";
import { getQuote } from "@/lib/market";

const NOW = Date.UTC(2026, 11, 30, 12);
const PRICE = getQuote("TCS", NOW)!.price;
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 0.01, `${actual} is not ${expected}`);

mock.timers.enable({ apis: ["Date"], now: NOW });
beforeEach(resetDb);

const order = (type: string, quantity: unknown, extra = {}) => ({ symbol: "TCS", type, quantity, ...extra });

test("buying takes the cost from the balance and records the holding and transaction", async () => {
  const user = await addUser();
  const res = await trade(post(order("BUY", 10), user.id));

  assert.equal(res.status, 200);
  assert.equal((await res.json()).price, PRICE);
  near(db.user.rows[0].virtualBalance, 100000 - PRICE * 10);
  assert.equal(db.holding.rows[0].quantity, 10);
  near(db.holding.rows[0].avgPrice, PRICE);
  assert.equal(db.stockTransaction.rows[0].type, "BUY");
});

test("a price sent by the client is ignored", async () => {
  const user = await addUser();
  await trade(post(order("BUY", 10, { price: 0.01 }), user.id));
  await trade(post(order("SELL", 10, { price: 1_000_000 }), user.id));
  near(db.user.rows[0].virtualBalance, 100000);
});

test("negative, zero, fractional and text quantities are refused", async () => {
  const user = await addUser();
  for (const quantity of [-10, 0, 1.5, "10", null, 1e12]) {
    for (const type of ["BUY", "SELL"]) {
      assert.equal((await trade(post(order(type, quantity), user.id))).status, 400, `${type} ${quantity}`);
    }
  }
  assert.equal(db.user.rows[0].virtualBalance, 100000);
  assert.equal(db.stockTransaction.rows.length, 0);
});

test("only listed stocks and known order types are accepted", async () => {
  const user = await addUser();
  assert.equal((await trade(post({ symbol: "FAKE", type: "BUY", quantity: 1 }, user.id))).status, 404);
  assert.equal((await trade(post(order("SHORT", 1), user.id))).status, 400);
});

test("buying more of a stock averages the price by quantity", async () => {
  const user = await addUser();
  await db.holding.create({ data: { userId: user.id, stockSymbol: "TCS", quantity: 30, avgPrice: 100 } });
  await trade(post(order("BUY", 10), user.id));

  assert.equal(db.holding.rows.length, 1);
  assert.equal(db.holding.rows[0].quantity, 40);
  near(db.holding.rows[0].avgPrice, (30 * 100 + 10 * PRICE) / 40);
});

test("an order may use the whole balance but not more", async () => {
  const user = await addUser({ virtualBalance: PRICE * 2 });

  const tooMuch = await trade(post(order("BUY", 3), user.id));
  assert.equal(tooMuch.status, 400);
  assert.deepEqual(await tooMuch.json(), { error: "Insufficient balance" });
  assert.equal(db.holding.rows.length, 0);

  assert.equal((await trade(post(order("BUY", 2), user.id))).status, 200);
  near(db.user.rows[0].virtualBalance, 0);
});

test("selling part of a holding keeps the rest at the same average price", async () => {
  const user = await addUser({ virtualBalance: 0 });
  await db.holding.create({ data: { userId: user.id, stockSymbol: "TCS", quantity: 10, avgPrice: 100 } });
  await trade(post(order("SELL", 4), user.id));

  near(db.user.rows[0].virtualBalance, PRICE * 4);
  assert.equal(db.holding.rows[0].quantity, 6);
  assert.equal(db.holding.rows[0].avgPrice, 100);

  await trade(post(order("SELL", 6), user.id));
  assert.equal(db.holding.rows.length, 0);
});

test("a user cannot sell more than they hold, or shares held by someone else", async () => {
  const owner = await addUser();
  const other = await addUser({ email: "ravi@gmail.com" });
  await db.holding.create({ data: { userId: owner.id, stockSymbol: "TCS", quantity: 5, avgPrice: 100 } });

  assert.equal((await trade(post(order("SELL", 6), owner.id))).status, 400);
  assert.equal((await trade(post(order("SELL", 1), other.id))).status, 400);
  assert.equal(db.holding.rows[0].quantity, 5);
  assert.deepEqual(db.user.rows.map((user) => user.virtualBalance), [100000, 100000]);
});

test("trading needs a signed-in user", async () => {
  assert.equal((await trade(post(order("BUY", 1)))).status, 401);
});
