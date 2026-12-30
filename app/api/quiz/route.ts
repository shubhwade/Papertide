import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { HttpError, parseId, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";

async function getQuiz(id: number) {
  const quiz = await prisma.quiz.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      category: true,
      passingScore: true,
      questions: {
        orderBy: { id: "asc" },
        // The answers and explanations are sent only after the quiz is submitted.
        select: { id: true, prompt: true, options: { orderBy: { id: "asc" }, select: { id: true, text: true } } },
      },
    },
  });
  if (!quiz) throw new HttpError(404, "Quiz not found");
  return quiz;
}

export const GET = route(async (request) => {
  const id = new URL(request.url).searchParams.get("id");
  if (id) return NextResponse.json(await getQuiz(parseId(id)));

  const userId = getUserId(request);
  const [quizzes, attempts] = await Promise.all([
    prisma.quiz.findMany({ orderBy: { id: "asc" }, include: { _count: { select: { questions: true } } } }),
    userId ? prisma.quizAttempt.findMany({ where: { userId }, orderBy: { id: "desc" } }) : [],
  ]);

  return NextResponse.json(
    quizzes.map((quiz) => {
      const mine = attempts.filter((attempt) => attempt.quizId === quiz.id);
      return {
        id: quiz.id,
        title: quiz.title,
        category: quiz.category,
        passingScore: quiz.passingScore,
        questionCount: quiz._count.questions,
        completed: mine.length > 0,
        passed: mine.some((attempt) => attempt.passed),
        lastScore: mine[0]?.score,
      };
    })
  );
});
