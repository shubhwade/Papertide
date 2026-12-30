import { addUser, db, post, resetDb } from "./support/fake-db";
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { POST as trade } from "@/app/api/stocks/trade/route";

beforeEach(resetDb);

const order = (type: string, quantity: number, price: number) => ({ symbol: "TCS", type, quantity, price });

test("buying takes the cost from the balance and records the holding and transaction", async () => {
  const user = await addUser();
  const res = await trade(post(order("BUY", 10, 3500), user.id));

  assert.equal(res.status, 200);
  assert.equal(db.user.rows[0].virtualBalance, 65000);
  assert.equal(db.holding.rows.length, 1);
  assert.equal(db.holding.rows[0].quantity, 10);
  assert.equal(db.holding.rows[0].avgPrice, 3500);
  assert.equal(db.stockTransaction.rows[0].type, "BUY");
});

test("buying more of a stock averages the price by quantity", async () => {
  const user = await addUser();
  await trade(post(order("BUY", 10, 100), user.id));
  await trade(post(order("BUY", 30, 200), user.id));

  assert.equal(db.holding.rows.length, 1);
  assert.equal(db.holding.rows[0].quantity, 40);
  assert.equal(db.holding.rows[0].avgPrice, 175);
});

test("an order may use the whole balance but not more", async () => {
  const user = await addUser({ virtualBalance: 1000 });

  const tooMuch = await trade(post(order("BUY", 11, 100), user.id));
  assert.equal(tooMuch.status, 400);
  assert.deepEqual(await tooMuch.json(), { error: "Insufficient balance" });
  assert.equal(db.holding.rows.length, 0);
  assert.equal(db.user.rows[0].virtualBalance, 1000);

  const exact = await trade(post(order("BUY", 10, 100), user.id));
  assert.equal(exact.status, 200);
  assert.equal(db.user.rows[0].virtualBalance, 0);
});

test("selling part of a holding keeps the rest at the same average price", async () => {
  const user = await addUser({ virtualBalance: 0 });
  await db.holding.create({ data: { userId: user.id, stockSymbol: "TCS", quantity: 10, avgPrice: 100 } });

  const res = await trade(post(order("SELL", 4, 150), user.id));

  assert.equal(res.status, 200);
  assert.equal(db.user.rows[0].virtualBalance, 600);
  assert.equal(db.holding.rows[0].quantity, 6);
  assert.equal(db.holding.rows[0].avgPrice, 100);
});

test("selling everything removes the holding and empties the portfolio value", async () => {
  const user = await addUser({ portfolioValue: 1000 });
  await db.holding.create({ data: { userId: user.id, stockSymbol: "TCS", quantity: 10, avgPrice: 100 } });

  await trade(post(order("SELL", 10, 150), user.id));

  assert.equal(db.holding.rows.length, 0);
  assert.equal(db.user.rows[0].portfolioValue, 0);
});

test("a user cannot sell more than they hold, or shares held by someone else", async () => {
  const owner = await addUser();
  const other = await addUser({ email: "ravi@gmail.com" });
  await db.holding.create({ data: { userId: owner.id, stockSymbol: "TCS", quantity: 5, avgPrice: 100 } });

  assert.equal((await trade(post(order("SELL", 6, 150), owner.id))).status, 400);
  assert.equal((await trade(post(order("SELL", 1, 150), other.id))).status, 400);
  assert.equal(db.holding.rows[0].quantity, 5);
  assert.equal(db.stockTransaction.rows.length, 0);
});

test("trading needs a signed-in user and a complete order", async () => {
  const user = await addUser();
  assert.equal((await trade(post(order("BUY", 1, 100)))).status, 401);
  assert.equal((await trade(post({ symbol: "TCS", type: "BUY" }, user.id))).status, 400);
  assert.equal(db.stockTransaction.rows.length, 0);
});
