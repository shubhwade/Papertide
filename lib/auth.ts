import jwt from "jsonwebtoken";
import { HttpError } from "./http";

const ACCESS_TOKEN_DAYS = 30;
const SESSION_COOKIE = "refreshToken";
const SESSION_COOKIE_DAYS = 90;

/**
 * Reads a signing secret. In production a missing secret is an error: falling back
 * to a value from this public repository would let anyone sign in as any user.
 */
export function requireSecret(name: "JWT_SECRET" | "JWT_REFRESH_SECRET" | "NEXTAUTH_SECRET"): string {
  const value = process.env[name];
  if (value) return value;
  if (process.env.NODE_ENV === "production") throw new Error(`${name} is not set`);
  return `development-only-${name}`;
}

export function signAccessToken(userId: number): string {
  return jwt.sign({ userId }, requireSecret("JWT_SECRET"), { expiresIn: `${ACCESS_TOKEN_DAYS}d` });
}

/** Cookie that tells proxy.ts a browser has signed in. API routes never accept it. */
export function sessionCookie(userId: number) {
  return {
    name: SESSION_COOKIE,
    value: jwt.sign({ userId }, requireSecret("JWT_REFRESH_SECRET"), { expiresIn: `${SESSION_COOKIE_DAYS}d` }),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_COOKIE_DAYS * 24 * 60 * 60,
  };
}

export function clearedSessionCookie() {
  return { name: SESSION_COOKIE, value: "", path: "/", maxAge: 0 };
}

/** The signed-in user's id, or null when the token is missing, forged or expired. */
export function getUserId(request: Request): number | null {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const secret = requireSecret("JWT_SECRET");
  try {
    const payload = jwt.verify(header.slice(7), secret);
    return typeof payload === "object" && typeof payload.userId === "number" ? payload.userId : null;
  } catch {
    return null;
  }
}

export function requireUserId(request: Request): number {
  const userId = getUserId(request);
  if (userId === null) throw new HttpError(401, "Not authenticated");
  return userId;
}
