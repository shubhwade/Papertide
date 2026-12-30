import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_LESSONS } from "@/prisma/lessons-data";
import { ALL_QUIZZES } from "@/prisma/quiz-data";

test("lesson titles are unique and every lesson has content", () => {
  assert.equal(new Set(ALL_LESSONS.map((lesson) => lesson.title)).size, ALL_LESSONS.length);
  for (const lesson of ALL_LESSONS) assert.ok(lesson.content.trim().length > 100, lesson.title);
});

test("every quiz belongs to a lesson and can be passed", () => {
  const titles = new Set(ALL_LESSONS.map((lesson) => lesson.title));
  for (const quiz of ALL_QUIZZES) {
    assert.ok(titles.has(quiz.forLesson), `${quiz.title}: no lesson called "${quiz.forLesson}"`);
    assert.ok(quiz.passingScore >= 1 && quiz.passingScore <= quiz.questions.length, quiz.title);
  }
});

test("every question has exactly one right answer and no repeated options", () => {
  for (const { prompt, options } of ALL_QUIZZES.flatMap((quiz) => quiz.questions)) {
    assert.equal(options.filter((option) => option.isCorrect).length, 1, prompt);
    assert.equal(new Set(options.map((option) => option.text)).size, options.length, prompt);
  }
});

test("quiz titles are unique, because seeding matches quizzes by title", () => {
  assert.equal(new Set(ALL_QUIZZES.map((quiz) => quiz.title)).size, ALL_QUIZZES.length);
});
