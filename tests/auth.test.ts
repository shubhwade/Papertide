import { addUser, db, get, post, resetDb } from "./support/fake-db";
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { NextRequest } from "next/server";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as me } from "@/app/api/auth/me/route";
import { POST as signup } from "@/app/api/auth/signup/route";
import { getUserId, requireSecret } from "@/lib/auth";
import { proxy } from "@/proxy";

beforeEach(resetDb);

let address = 0;
/** Every call comes from a new address, so the rate limit stays out of the way. */
function from(request: Request, ip = `10.0.0.${++address}`) {
  request.headers.set("x-forwarded-for", ip);
  return request;
}

const credentials = { email: "asha@gmail.com", password: "correct horse" };
const withToken = (token: string) =>
  new Request("http://localhost/api", { headers: { authorization: `Bearer ${token}` } });

test("signing up creates an account with ₹1,00,000 and never stores the plain password", async () => {
  const res = await signup(from(post({ ...credentials, name: "Asha" })));
  const body = await res.json();

  assert.equal(res.status, 201);
  const [user] = db.user.rows;
  assert.equal(user.virtualBalance, 100000);
  assert.notEqual(user.passwordHash, credentials.password);
  assert.equal("passwordHash" in body, false);
  assert.equal(getUserId(withToken(body.accessToken)), user.id);
  assert.match(res.headers.get("set-cookie") ?? "", /refreshToken=.*HttpOnly/i);
});

test("sign-up rejects missing details, short passwords and other mail providers", async () => {
  for (const body of [
    { email: credentials.email },
    { ...credentials, password: "short" },
    { ...credentials, password: "x".repeat(73) },
    { ...credentials, email: "asha@example.com" },
    { ...credentials, email: "asha@gmail.com.example.com" },
    { ...credentials, email: "@gmail.com" },
    { ...credentials, email: { contains: "@gmail.com" } },
    null,
  ]) {
    assert.equal((await signup(from(post(body)))).status, 400, JSON.stringify(body));
  }
  assert.equal(db.user.rows.length, 0);
});

test("an email is one account whatever its letter case", async () => {
  assert.equal((await signup(from(post({ ...credentials, email: " Asha@Gmail.com " })))).status, 201);
  assert.equal((await signup(from(post(credentials)))).status, 400);
  assert.equal(db.user.rows[0].email, "asha@gmail.com");
  assert.equal((await login(from(post({ ...credentials, email: "ASHA@gmail.com" })))).status, 200);
});

test("login needs the right password and doesn't reveal which part was wrong", async () => {
  await signup(from(post(credentials)));
  const wrongPassword = await login(from(post({ ...credentials, password: "guess" })));
  const unknownUser = await login(from(post({ ...credentials, email: "ravi@gmail.com" })));
  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownUser.status, 401);
  assert.deepEqual(await wrongPassword.json(), await unknownUser.json());
});

test("password guessing is stopped after ten tries a minute", async () => {
  const guess = () => login(from(post({ ...credentials, password: "guess" }), "203.0.113.9"));
  for (let i = 0; i < 10; i++) assert.equal((await guess()).status, 401);
  assert.equal((await guess()).status, 429);
  assert.equal((await login(from(post(credentials), "203.0.113.10"))).status, 401);
});

test("missing, forged and expired tokens are refused, and so are deleted accounts", async () => {
  const user = await addUser();
  assert.equal(getUserId(get("/api", user.id)), user.id);
  assert.equal(getUserId(get()), null);
  assert.equal(getUserId(withToken(jwt.sign({ userId: user.id }, "another-secret"))), null);
  assert.equal(getUserId(withToken(jwt.sign({ userId: user.id }, "test-secret", { expiresIn: -1 }))), null);
  // The cookie's token is signed with a different secret and is not an API token.
  assert.equal(getUserId(withToken(jwt.sign({ userId: user.id }, "test-refresh-secret"))), null);

  assert.equal((await me(get("/api/auth/me", user.id))).status, 200);
  assert.equal((await me(get("/api/auth/me", 999))).status, 401);
});

test("a missing secret stops production instead of using a public default", () => {
  const env = process.env as Record<string, string | undefined>;
  const { NODE_ENV, NEXTAUTH_SECRET } = env;
  delete env.NEXTAUTH_SECRET;
  try {
    env.NODE_ENV = "production";
    assert.throws(() => requireSecret("NEXTAUTH_SECRET"), /NEXTAUTH_SECRET is not set/);
    env.NODE_ENV = "development";
    assert.ok(requireSecret("NEXTAUTH_SECRET"));
  } finally {
    if (NODE_ENV === undefined) delete env.NODE_ENV;
    else env.NODE_ENV = NODE_ENV;
    if (NEXTAUTH_SECRET !== undefined) env.NEXTAUTH_SECRET = NEXTAUTH_SECRET;
  }
});

test("the dashboard redirects visitors with no session, for every way of signing in", () => {
  const visit = (cookie?: string) =>
    proxy(new NextRequest("http://localhost/dashboard/stocks", { headers: cookie ? { cookie } : {} })).headers.get("location");

  assert.equal(visit(), "http://localhost/login");
  assert.equal(visit("theme=dark"), "http://localhost/login");
  assert.equal(visit("refreshToken=abc"), null);
  assert.equal(visit("next-auth.session-token=abc"), null);
  assert.equal(visit("__Secure-next-auth.session-token.0=abc"), null);
});

test("logging out removes the session cookie", async () => {
  assert.match((await logout(post({}))).headers.get("set-cookie") ?? "", /refreshToken=;.*Max-Age=0/i);
});
