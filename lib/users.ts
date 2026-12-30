import { prisma } from "./prisma";

/** Finds an account by email in any letter case. New accounts are stored in lower case. */
export function findUserByEmail(email: string) {
  return prisma.user.findFirst({ where: { email: { equals: email.trim(), mode: "insensitive" } } });
}
