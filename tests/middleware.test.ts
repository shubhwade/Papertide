import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";

const visit = (path: string, headers?: HeadersInit) =>
  middleware(new NextRequest(`http://localhost${path}`, { headers })).headers.get("location");

test("public pages and API routes are never redirected", () => {
  for (const path of ["/", "/docs", "/login", "/api/stocks/holdings"]) assert.equal(visit(path), null, path);
});

test("the dashboard opens for a visitor who has a session cookie", () => {
  assert.equal(visit("/dashboard", { cookie: "refreshToken=abc" }), null);
});
