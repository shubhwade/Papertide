import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { syncChallengesQuietly } from "@/lib/challenges";
import { HttpError, isDuplicate, parseId, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const POINTS = 10;

type Context = { params: Promise<{ id: string }> };

export const POST = route(async (request, { params }: Context) => {
  const userId = requireUserId(request);
  const lessonId = parseId((await params).id);

  if (!(await prisma.lesson.findUnique({ where: { id: lessonId }, select: { id: true } }))) {
    throw new HttpError(404, "Lesson not found");
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Fails if the lesson is already completed, which also cancels the points.
      await tx.completedLesson.create({ data: { userId, lessonId } });
      await tx.user.update({ where: { id: userId }, data: { totalPoints: { increment: POINTS } } });
    });
  } catch (error) {
    if (isDuplicate(error)) return NextResponse.json({ success: true, pointsEarned: 0 });
    throw error;
  }

  await syncChallengesQuietly(userId);
  return NextResponse.json({ success: true, pointsEarned: POINTS });
});
