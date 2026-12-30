import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { HttpError, parseId, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

export const POST = route(async (request, { params }: Context) => {
  const userId = requireUserId(request);
  const challengeId = parseId((await params).id);

  if (!(await prisma.challenge.findUnique({ where: { id: challengeId } }))) {
    throw new HttpError(404, "Challenge not found");
  }

  const progress = await prisma.challengeProgress.upsert({
    where: { userId_challengeId: { userId, challengeId } },
    create: { userId, challengeId, status: "IN_PROGRESS", progress: 0, startedAt: new Date() },
    update: {},
  });
  return NextResponse.json({ success: true, progress });
});
