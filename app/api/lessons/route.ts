import { NextResponse } from "next/server";
import { LessonCategory } from "@prisma/client";
import { getUserId } from "@/lib/auth";
import { HttpError, route } from "@/lib/http";
import { lessonSummary, readingMinutes } from "@/lib/lesson";
import { prisma } from "@/lib/prisma";

const isCategory = (value: string): value is LessonCategory => value in LessonCategory;

export const GET = route(async (request) => {
  const category = new URL(request.url).searchParams.get("category");
  if (category && !isCategory(category)) throw new HttpError(400, "Unknown category");

  const userId = getUserId(request);
  const [lessons, completed] = await Promise.all([
    prisma.lesson.findMany({
      where: category ? { category: category as LessonCategory } : undefined,
      orderBy: { id: "asc" },
    }),
    userId ? prisma.completedLesson.findMany({ where: { userId }, select: { lessonId: true } }) : [],
  ]);

  const done = new Set(completed.map((row) => row.lessonId));
  // The text itself is most of the response, and only a lesson's own page shows it.
  return NextResponse.json(
    lessons.map(({ id, title, category, content }) => ({
      id,
      title,
      category,
      summary: lessonSummary(content),
      minutes: readingMinutes(content),
      completed: done.has(id),
    }))
  );
});
