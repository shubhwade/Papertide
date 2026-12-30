import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { sessionCookie, signAccessToken } from "@/lib/auth";
import { HttpError, readBody, route } from "@/lib/http";
import { clientIp, enforceRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { findUserByEmail } from "@/lib/users";

const schema = z.object({
  email: z.string("Email and password required").min(1, "Email and password required"),
  password: z.string("Email and password required").min(1, "Email and password required"),
});

export const POST = route(async (request) => {
  enforceRateLimit(`login:${clientIp(request)}`, RATE_LIMITS.auth);
  const { email, password } = await readBody(request, schema);

  const user = await findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, "Invalid credentials");
  }

  const response = NextResponse.json({
    userId: user.id,
    email: user.email,
    accessToken: signAccessToken(user.id),
  });
  response.cookies.set(sessionCookie(user.id));
  return response;
});
