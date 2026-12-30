import { addUser, db, post, resetDb, tokenFor } from "./support/fake-db";
import { beforeEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as signup } from "@/app/api/auth/signup/route";
import { verifyAuth } from "@/lib/auth";

beforeEach(resetDb);

const credentials = { email: "asha@gmail.com", password: "correct horse" };
const withToken = (token: string) =>
  new Request("http://localhost/api", { headers: { authorization: `Bearer ${token}` } });

test("signing up creates an account with ₹1,00,000 and never stores the plain password", async () => {
  const res = await signup(post(credentials));
  const body = await res.json();

  assert.equal(res.status, 201);
  const [user] = db.user.rows;
  assert.equal(user.virtualBalance, 100000);
  assert.notEqual(user.passwordHash, credentials.password);
  assert.equal("passwordHash" in body, false);
  assert.equal(await verifyAuth(withToken(body.accessToken)), user.id);
  assert.match(res.headers.get("set-cookie") ?? "", /refreshToken=.*HttpOnly/i);
});

test("sign-up rejects missing details, other mail providers and existing accounts", async () => {
  assert.equal((await signup(post({ email: credentials.email }))).status, 400);
  assert.equal((await signup(post({ ...credentials, email: "asha@example.com" }))).status, 400);
  assert.equal((await signup(post({ ...credentials, email: "asha@gmail.com.example.com" }))).status, 400);
  assert.equal(db.user.rows.length, 0);

  assert.equal((await signup(post(credentials))).status, 201);
  assert.equal((await signup(post(credentials))).status, 400);
  assert.equal(db.user.rows.length, 1);
});

test("login works with the right password only, and doesn't reveal which part was wrong", async () => {
  await signup(post(credentials));

  assert.equal((await login(post(credentials))).status, 200);

  const wrongPassword = await login(post({ ...credentials, password: "guess" }));
  const unknownUser = await login(post({ ...credentials, email: "ravi@gmail.com" }));
  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownUser.status, 401);
  assert.deepEqual(await wrongPassword.json(), await unknownUser.json());
});

test("verifyAuth rejects missing, forged and expired tokens", async () => {
  mock.method(console, "error", () => {});
  const user = await addUser();
  const forged = jwt.sign({ userId: user.id }, "another-secret");
  const expired = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: -1 });

  assert.equal(await verifyAuth(withToken(tokenFor(user.id))), user.id);
  assert.equal(await verifyAuth(new Request("http://localhost/api")), null);
  assert.equal(await verifyAuth(withToken(forged)), null);
  assert.equal(await verifyAuth(withToken(expired)), null);
});
