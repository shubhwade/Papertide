import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { HttpError, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const GET = route(async (request) => {
  const user = await prisma.user.findUnique({
    where: { id: requireUserId(request) },
    select: { id: true, email: true, name: true, totalPoints: true, virtualBalance: true },
  });
  // A valid token for a deleted account is no longer a session.
  if (!user) throw new HttpError(401, "Not authenticated");
  return NextResponse.json({ ...user, virtualBalance: Number(user.virtualBalance) });
});
