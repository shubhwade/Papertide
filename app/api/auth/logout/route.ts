import { NextResponse } from "next/server";
import { clearedSessionCookie } from "@/lib/auth";
import { route } from "@/lib/http";

export const POST = route(async () => {
  const response = NextResponse.json({ success: true });
  response.cookies.set(clearedSessionCookie());
  return response;
});
