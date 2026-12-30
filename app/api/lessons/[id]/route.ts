import { NextResponse } from "next/server";
import { HttpError, parseId, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (_request, { params }: Context) => {
  const lesson = await prisma.lesson.findUnique({ where: { id: parseId((await params).id) } });
  if (!lesson) throw new HttpError(404, "Lesson not found");
  return NextResponse.json(lesson);
});
