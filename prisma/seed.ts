import { ChallengeDifficulty, PrismaClient } from "@prisma/client";
import { ALL_LESSONS } from "./lessons-data";
import { ADVANCED_QUIZZES, BEGINNER_QUIZZES, INTERMEDIATE_QUIZZES, type QuizData } from "./quiz-data";

const prisma = new PrismaClient();

// Safe to run again at any time: rows are matched by title and updated in place,
// so learners keep their completed lessons, quiz attempts and certificates.

async function seedLessons() {
  for (const lesson of ALL_LESSONS) {
    const existing = await prisma.lesson.findFirst({ where: { title: lesson.title }, select: { id: true } });
    if (existing) await prisma.lesson.update({ where: { id: existing.id }, data: lesson });
    else await prisma.lesson.create({ data: lesson });
  }
}

async function seedQuiz(quiz: QuizData, category: string) {
  const data = { title: quiz.title, category, passingScore: quiz.passingScore };
  const existing = await prisma.quiz.findFirst({ where: { title: quiz.title }, select: { id: true } });
  const { id } = existing
    ? await prisma.quiz.update({ where: { id: existing.id }, data })
    : await prisma.quiz.create({ data });

  // Nothing points at individual questions, so replacing them loses no progress.
  await prisma.$transaction([
    prisma.quizQuestion.deleteMany({ where: { quizId: id } }),
    ...quiz.questions.map(({ prompt, explanation, options }) =>
      prisma.quizQuestion.create({ data: { quizId: id, prompt, explanation, options: { create: options } } })
    ),
  ]);
}

// lib/challenges.ts works out progress by title, so change both together.
const CHALLENGES = [
  {
    title: "First Trade",
    goalDescription: "Complete your first stock purchase",
    rewardPoints: 50,
    difficulty: ChallengeDifficulty.EASY,
    durationDays: null
  },
  {
    title: "Portfolio Builder",
    goalDescription: "Hold at least 5 different stocks",
    rewardPoints: 100,
    difficulty: ChallengeDifficulty.MEDIUM,
    durationDays: 30
  },
  {
    title: "Consistent Investor",
    goalDescription: "Complete 10 trades",
    rewardPoints: 150,
    difficulty: ChallengeDifficulty.MEDIUM,
    durationDays: 30
  },
  {
    title: "Knowledge Seeker",
    goalDescription: "Complete 5 lessons",
    rewardPoints: 100,
    difficulty: ChallengeDifficulty.EASY,
    durationDays: null
  },
  {
    title: "Quiz Master",
    goalDescription: "Pass all beginner quizzes",
    rewardPoints: 200,
    difficulty: ChallengeDifficulty.MEDIUM,
    durationDays: null
  },
  {
    title: "Profit Maker",
    goalDescription: "Achieve 10% portfolio growth",
    rewardPoints: 300,
    difficulty: ChallengeDifficulty.HARD,
    durationDays: 60
  }
];

async function seedChallenges() {
  for (const challenge of CHALLENGES) {
    const existing = await prisma.challenge.findFirst({ where: { title: challenge.title }, select: { id: true } });
    if (existing) await prisma.challenge.update({ where: { id: existing.id }, data: challenge });
    else await prisma.challenge.create({ data: challenge });
  }
}

async function main() {
  await seedLessons();
  for (const quiz of BEGINNER_QUIZZES) await seedQuiz(quiz, "BEGINNER");
  for (const quiz of INTERMEDIATE_QUIZZES) await seedQuiz(quiz, "INTERMEDIATE");
  for (const quiz of ADVANCED_QUIZZES) await seedQuiz(quiz, "ADVANCED");
  await seedChallenges();
  console.log("Seeded lessons, quizzes and challenges.");
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
