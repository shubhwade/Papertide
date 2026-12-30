import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { sessionCookie, signAccessToken } from "@/lib/auth";
import { HttpError, isDuplicate, readBody, route } from "@/lib/http";
import { STARTING_BALANCE } from "@/lib/portfolio";
import { prisma } from "@/lib/prisma";
import { clientIp, enforceRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { findUserByEmail } from "@/lib/users";

const schema = z.object({
  email: z
    .string("Email and password required")
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address"))
    .refine((email) => email.endsWith("@gmail.com"), "Only @gmail.com addresses are allowed"),
  password: z
    .string("Email and password required")
    .min(8, "Password must be at least 8 characters")
    // bcrypt ignores everything after 72 bytes.
    .refine((password) => Buffer.byteLength(password) <= 72, "Password is too long"),
  name: z.string().trim().max(80, "Name is too long").optional(),
});

export const POST = route(async (request) => {
  enforceRateLimit(`signup:${clientIp(request)}`, RATE_LIMITS.auth);
  const { email, password, name } = await readBody(request, schema);

  if (await findUserByEmail(email)) throw new HttpError(400, "User already exists");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user
    .create({ data: { email, passwordHash, name: name || null, virtualBalance: STARTING_BALANCE } })
    .catch((error) => {
      if (isDuplicate(error)) throw new HttpError(400, "User already exists");
      throw error;
    });

  const response = NextResponse.json(
    { userId: user.id, email: user.email, name: user.name, accessToken: signAccessToken(user.id) },
    { status: 201 }
  );
  response.cookies.set(sessionCookie(user.id));
  return response;
});
