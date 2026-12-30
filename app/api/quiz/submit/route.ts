import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/lib/auth";
import { syncChallengesQuietly } from "@/lib/challenges";
import { HttpError, readBody, route } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const POINTS = 100;

const schema = z.object({
  quizId: z.int("Invalid quiz").positive("Invalid quiz"),
  /** Question id to chosen option id. */
  answers: z.record(z.string(), z.int(), "Invalid answers"),
});

export const POST = route(async (request) => {
  const userId = requireUserId(request);
  const { quizId, answers } = await readBody(request, schema);

  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: { questions: { orderBy: { id: "asc" }, include: { options: true } } },
  });
  if (!quiz) throw new HttpError(404, "Quiz not found");

  const review = quiz.questions.map((question) => ({
    questionId: question.id,
    correctOptionId: question.options.find((option) => option.isCorrect)?.id ?? null,
    explanation: question.explanation,
  }));
  const score = review.filter(
    ({ questionId, correctOptionId }) => correctOptionId !== null && answers[questionId] === correctOptionId
  ).length;
  const passed = score >= quiz.passingScore;

  const reward = await prisma.$transaction(async (tx) => {
    // Changing the user row makes simultaneous submissions wait for each other,
    // so only one of them can be the first pass.
    await tx.user.update({ where: { id: userId }, data: { totalPoints: { increment: 0 } } });
    const firstPass = passed && (await tx.quizAttempt.count({ where: { userId, quizId, passed: true } })) === 0;
    const attempt = await tx.quizAttempt.create({ data: { userId, quizId, score, passed } });
    if (!firstPass) return { pointsEarned: 0 };

    await tx.user.update({ where: { id: userId }, data: { totalPoints: { increment: POINTS } } });
    const certificate = await tx.certificate.create({
      data: {
        userId,
        quizAttemptId: attempt.id,
        certificateId: `LVX-${randomUUID()}`,
        name: quiz.title,
        title: "LearnVestX Certificate",
      },
    });
    return { pointsEarned: POINTS, certificateId: certificate.certificateId };
  });

  if (passed) await syncChallengesQuietly(userId);
  return NextResponse.json({ score, passed, review, ...reward });
});
