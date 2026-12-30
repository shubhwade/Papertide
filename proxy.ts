import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIES = [
  "refreshToken", // email sign-in
  "next-auth.session-token", // Google or GitHub sign-in, over http
  "__Secure-next-auth.session-token", // the same over https
];

/**
 * Sends visitors with no session cookie to the login page before the dashboard
 * loads. This is only a shortcut: the API checks the token on every request.
 */
export function proxy(request: NextRequest) {
  const signedIn = request.cookies
    .getAll()
    // NextAuth splits a long session into cookies ending in .0, .1 and so on.
    .some(({ name, value }) => value && SESSION_COOKIES.includes(name.replace(/\.\d+$/, "")));
  return signedIn ? NextResponse.next() : NextResponse.redirect(new URL("/login", request.url));
}

export const config = { matcher: ["/dashboard/:path*"] };
