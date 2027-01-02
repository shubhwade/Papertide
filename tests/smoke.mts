// Checks a running copy of the app and its real PostgreSQL database from end to end:
//   npm run build && npm start        (in one terminal)
//   npm run test:smoke                (in another)
// It creates two accounts, so point it at a test database.
import assert from "node:assert/strict";

const BASE = process.env.SMOKE_URL ?? "http://localhost:3000";

async function call(path: string, { body, token }: { body?: unknown; token?: string } = {}) {
  const response = await fetch(BASE + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
  const text = await response.text();
  return { status: response.status, headers: response.headers, text, json: () => JSON.parse(text) };
}

async function newUser(name: string): Promise<string> {
  const email = `smoke.${name}.${Date.now()}@gmail.com`.toLowerCase();
  const res = await call("/api/auth/signup", { body: { email, password: "smoke-test-password", name } });
  assert.equal(res.status, 201, res.text);
  return res.json().accessToken;
}

async function step(name: string, run: () => Promise<void>) {
  await run();
  console.log(`ok  ${name}`);
}

const token = await newUser("Smoke");
const points = async () => (await call("/api/auth/me", { token })).json().totalPoints;

await step("public pages load, and the dashboard asks visitors to sign in", async () => {
  for (const path of ["/", "/docs", "/about", "/contact", "/privacy", "/terms", "/login", "/signup", "/robots.txt", "/sitemap.xml"]) {
    assert.equal((await call(path)).status, 200, path);
  }
  const res = await call("/dashboard");
  assert.equal(res.status, 307);
  assert.equal(new URL(res.headers.get("location")!, BASE).pathname, "/login");
});

await step("a buy and a sell move cash and shares", async () => {
  const buy = await call("/api/stocks/trade", { token, body: { symbol: "TCS", type: "BUY", quantity: 2 } });
  assert.equal(buy.status, 200, buy.text);
  const sell = await call("/api/stocks/trade", { token, body: { symbol: "TCS", type: "SELL", quantity: 1 } });
  assert.equal(sell.status, 200, sell.text);
  const { portfolio, holdings } = (await call("/api/dashboard", { token })).json();
  assert.equal(holdings[0].quantity, 1);
  assert.ok(Math.abs(portfolio.availableCash - (100000 - buy.json().total + sell.json().total)) < 0.01);
});

await step("orders sent at the same moment cannot spend the same cash or shares twice", async () => {
  const racer = await newUser("Racer");
  const orders = (type: string, quantity: number) =>
    Promise.all(
      Array.from({ length: 8 }, () => call("/api/stocks/trade", { token: racer, body: { symbol: "INFY", type, quantity } }))
    );
  const accepted = (results: { status: number }[]) => results.filter((res) => res.status === 200).length;

  // 40 shares cost over half the balance, so only one of the eight can be paid for.
  assert.equal(accepted(await orders("BUY", 40)), 1);
  assert.equal(accepted(await orders("SELL", 40)), 1);
  const { portfolio, holdings } = (await call("/api/dashboard", { token: racer })).json();
  assert.equal(holdings.length, 0);
  assert.ok(Math.abs(portfolio.availableCash - 100000) < 2000, `cash is ${portfolio.availableCash}`);
});

await step("a quiz pays once, even when submitted several times at once", async () => {
  const [{ id }] = (await call("/api/quiz", { token })).json();
  const quiz = await call(`/api/quiz?id=${id}`, { token });
  assert.doesNotMatch(quiz.text, /isCorrect/);
  const failed = (await call("/api/quiz/submit", { token, body: { quizId: id, answers: {} } })).json();
  assert.equal(failed.passed, false);

  const answers = Object.fromEntries(
    failed.review.map((r: { questionId: number; correctOptionId: number }) => [r.questionId, r.correctOptionId])
  );
  const before = await points();
  const results = await Promise.all(
    Array.from({ length: 5 }, () => call("/api/quiz/submit", { token, body: { quizId: id, answers } }))
  );
  const certificates = results.map((res) => res.json().certificateId).filter(Boolean);
  assert.equal(certificates.length, 1);
  assert.equal((await points()) - before, 100);

  const page = await call(`/certificates/${certificates[0]}`);
  assert.equal(page.status, 200);
  assert.match(page.text, /Smoke/);
  assert.equal((await call("/certificates/unknown")).status, 404);
});

await step("a lesson pays once", async () => {
  const [{ id, summary, minutes, content }] = (await call("/api/lessons", { token })).json();
  assert.ok(summary && minutes >= 1 && content === undefined);
  assert.ok((await call(`/api/lessons/${id}`)).json().content);
  const before = await points();
  await Promise.all(Array.from({ length: 5 }, () => call(`/api/lessons/${id}/complete`, { token, body: {} })));
  assert.equal((await points()) - before, 10);
});

await step("challenges, leaderboards and saved SIPs work", async () => {
  const challenges = (await call("/api/challenges", { token })).json();
  assert.equal(challenges.find((c: { title: string }) => c.title === "First Trade").userProgress.status, "COMPLETED");
  for (const type of ["portfolio", "points", "challenges"]) {
    const res = await call(`/api/leaderboard?type=${type}`);
    assert.equal(res.status, 200, res.text);
    assert.doesNotMatch(res.text, /@/);
  }
  const plan = { fundName: "Index", sipAmount: 5000, durationMonths: 120, expectedReturn: 12 };
  assert.equal((await call("/api/sip/simulate", { token, body: plan })).status, 200);
  assert.equal((await call("/api/sip", { token })).json()[0].sipAmount, 5000);
});

console.log("Smoke test passed.");
