import NextAuth from "next-auth";
import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import GithubProvider from "next-auth/providers/github";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { requireSecret, signAccessToken } from "@/lib/auth";
import { STARTING_BALANCE } from "@/lib/portfolio";
import { findUserByEmail } from "@/lib/users";

const authOptions = (): NextAuthOptions => ({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    GithubProvider({
      clientId: process.env.GITHUB_CLIENT_ID || "",
      clientSecret: process.env.GITHUB_CLIENT_SECRET || "",
    }),
  ],
  secret: requireSecret("NEXTAUTH_SECRET"),
  callbacks: {
    async signIn({ user }) {
      if (!user.email) return false;

      try {
        const existingUser = await findUserByEmail(user.email);

        if (!existingUser) {
          // These accounts have no password, so store the hash of one nobody knows.
          const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
          await prisma.user.create({
            data: {
              email: user.email.toLowerCase(),
              name: user.name || null,
              passwordHash,
              virtualBalance: STARTING_BALANCE,
            },
          });
        }
        return true;
      } catch (error) {
        console.error("Error in signIn callback:", error);
        return false;
      }
    },
    async jwt({ token, user }) {
      if (user && user.email) {
        try {
          const dbUser = await findUserByEmail(user.email);
          if (dbUser) {
            token.accessToken = signAccessToken(dbUser.id);
            token.userId = dbUser.id;
          }
        } catch (error) {
          console.error("Error in jwt callback:", error);
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        (session as any).accessToken = token.accessToken;
        (session as any).userId = token.userId;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});

type Context = { params: Promise<{ nextauth: string[] }> };

// The options are read per request, so a build does not need the secrets.
const handler = (request: Request, context: Context) => NextAuth(authOptions())(request, context);

export { handler as GET, handler as POST };
