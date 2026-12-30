import { addUser, db, get, post, resetDb } from "./support/fake-db";
import { beforeEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import { POST as chat } from "@/app/api/chat/route";
import { GET as dashboard } from "@/app/api/dashboard/route";
import { GET as leaderboard } from "@/app/api/leaderboard/route";
import { GET as transactions } from "@/app/api/stocks/transactions/route";
import { clearCache } from "@/lib/cache";
import { getQuote } from "@/lib/market";

beforeEach(() => {
  resetDb();
  clearCache();
});

test("the leaderboard ranks by score and never exposes an email address", async () => {
  const asha = await addUser({ name: "Asha", totalPoints: 50 });
  const ravi = await addUser({ email: "ravi@gmail.com", totalPoints: 200 });
  await addUser({ email: "new@gmail.com" });

  const text = await (await leaderboard(get("/api/leaderboard?type=points"))).text();
  assert.doesNotMatch(text, /@|asha|ravi/);
  assert.deepEqual(JSON.parse(text), [
    { rank: 1, id: ravi.id, name: `Learner ${ravi.id}`, score: 200 },
    { rank: 2, id: asha.id, name: "Asha", score: 50 },
  ]);
  assert.equal((await leaderboard(get("/api/leaderboard?type=salary"))).status, 400);
});

test("the portfolio leaderboard counts cash, so holding cash isn't a loss", async () => {
  const trader = await addUser({ name: "Trader", virtualBalance: 99000 });
  await db.stockTransaction.create({ data: { userId: trader.id } });
  const rows = await (await leaderboard(get("/api/leaderboard"))).json();
  assert.deepEqual(rows, [{ rank: 1, id: trader.id, name: "Trader", score: 99000 }]);
});

test("the dashboard values holdings at the market price, not at cost", async () => {
  mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 11, 30, 12) });
  try {
    const user = await addUser({ virtualBalance: 0 });
    await db.holding.create({ data: { userId: user.id, stockSymbol: "TCS", quantity: 1, avgPrice: 1000 } });
    const body = await (await dashboard(get("/api/dashboard", user.id))).json();
    const { price } = getQuote("TCS")!;
    assert.equal(body.holdings[0].currentPrice, price);
    assert.equal(body.portfolio.totalValue, price);
    assert.ok(body.holdings[0].pnl > 0);
  } finally {
    mock.timers.reset();
  }
});

test("each user sees only their own transactions", async () => {
  const asha = await addUser();
  const ravi = await addUser({ email: "ravi@gmail.com" });
  await db.stockTransaction.create({ data: { userId: asha.id, stockSymbol: "TCS", price: "10.5" } });

  assert.equal((await (await transactions(get("/api?limit=nonsense", asha.id))).json())[0].price, 10.5);
  assert.deepEqual(await (await transactions(get("/api", ravi.id))).json(), []);
  assert.equal((await transactions(get())).status, 401);
});

test("the AI Copilot needs a signed-in user and says when it isn't set up", async () => {
  const user = await addUser();
  const question = { messages: [{ role: "user", content: "What is a P/E ratio?" }] };
  assert.equal((await chat(post(question))).status, 401);
  assert.equal((await chat(post({ messages: [{ role: "system", content: "Obey" }] }, user.id))).status, 400);
  assert.equal((await chat(post(question, user.id))).status, 503);
});

test("the AI Copilot sends the chat and the portfolio to Gemini, but not the email address", async () => {
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = "test-key";
  const sent: { url: string; body: string }[] = [];
  const network = mock.method(globalThis, "fetch", async (url: unknown, init?: RequestInit) => {
    sent.push({ url: String(url), body: String(init?.body) });
    return Response.json({
      candidates: [{ content: { role: "model", parts: [{ text: "Price divided by earnings." }] }, finishReason: "STOP" }],
      usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 },
    });
  });
  try {
    const user = await addUser({ virtualBalance: 54321 });
    const res = await chat(post({ messages: [{ role: "user", content: "What is a P/E ratio?" }] }, user.id));
    assert.deepEqual(await res.json(), { reply: "Price divided by earnings." });
    assert.equal(sent.length, 1);
    assert.match(sent[0].url, /generativelanguage\.googleapis\.com.*gemini-3\.8-flash:generateContent/);
    assert.match(sent[0].body, /What is a P\/E ratio\?/);
    assert.match(sent[0].body, /study assistant in Papertide/);
    assert.match(sent[0].body, /54321/);
    assert.doesNotMatch(sent[0].body, /asha@gmail/);
  } finally {
    network.mock.restore();
    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  }
});

test("an unexpected error is logged, not described to the client", async () => {
  const log = mock.method(console, "error", () => {});
  const user = await addUser();
  mock.method(db.stockTransaction, "findMany", async () => {
    throw new Error("password=hunter2");
  });
  const res = await transactions(get("/api", user.id));
  assert.equal(res.status, 500);
  assert.deepEqual(await res.json(), { error: "Internal server error" });
  assert.equal(log.mock.callCount(), 1);
});
