import { addUser, db, get, post, resetDb } from "./support/fake-db";
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { POST as completeLesson } from "@/app/api/lessons/[id]/complete/route";
import { GET as listLessons } from "@/app/api/lessons/route";
import { GET as getQuiz } from "@/app/api/quiz/route";
import { POST as submitQuiz } from "@/app/api/quiz/submit/route";

beforeEach(resetDb);

// Three questions; the right option of question N has the id N * 10.
const addQuiz = () =>
  db.quiz.create({
    data: {
      title: "Basics",
      passingScore: 2,
      questions: [1, 2, 3].map((id) => ({
        id,
        prompt: `Question ${id}`,
        explanation: `Because ${id}`,
        options: [
          { id: id * 10, text: "Right", isCorrect: true },
          { id: id * 10 + 1, text: "Wrong", isCorrect: false },
        ],
      })),
    },
  });

const pass = { 1: 10, 2: 20, 3: 31 };

test("the answers are not sent with the questions", async () => {
  const quiz = await addQuiz();
  const text = await (await getQuiz(get(`/api/quiz?id=${quiz.id}`))).text();
  assert.match(text, /Question 1/);
  assert.doesNotMatch(text, /isCorrect|Because/);
});

test("reaching the passing score earns 100 points, a certificate and a review", async () => {
  const user = await addUser();
  const quiz = await addQuiz();
  const body = await (await submitQuiz(post({ quizId: quiz.id, answers: pass }, user.id))).json();

  assert.equal(body.score, 2);
  assert.equal(body.passed, true);
  assert.equal(body.pointsEarned, 100);
  assert.deepEqual(body.review[2], { questionId: 3, correctOptionId: 30, explanation: "Because 3" });
  assert.equal(db.user.rows[0].totalPoints, 100);
  assert.equal(db.certificate.rows[0].certificateId, body.certificateId);
});

test("passing again earns no more points or certificates", async () => {
  const user = await addUser();
  const quiz = await addQuiz();
  await submitQuiz(post({ quizId: quiz.id, answers: pass }, user.id));
  const again = await (await submitQuiz(post({ quizId: quiz.id, answers: pass }, user.id))).json();

  assert.equal(again.passed, true);
  assert.equal(again.pointsEarned, 0);
  assert.equal(db.quizAttempt.rows.length, 2);
  assert.equal(db.certificate.rows.length, 1);
  assert.equal(db.user.rows[0].totalPoints, 100);
});

test("a failed quiz earns nothing, and a later pass still counts as the first", async () => {
  const user = await addUser();
  const quiz = await addQuiz();
  const failed = await (await submitQuiz(post({ quizId: quiz.id, answers: { 1: 10 } }, user.id))).json();
  assert.equal(failed.passed, false);
  assert.equal(db.user.rows[0].totalPoints, 0);

  await submitQuiz(post({ quizId: quiz.id, answers: pass }, user.id));
  assert.equal(db.user.rows[0].totalPoints, 100);
});

test("quizzes need a signed-in user, an existing quiz and valid answers", async () => {
  const user = await addUser();
  const quiz = await addQuiz();
  assert.equal((await submitQuiz(post({ quizId: quiz.id, answers: {} }))).status, 401);
  assert.equal((await submitQuiz(post({ quizId: 99, answers: {} }, user.id))).status, 404);
  assert.equal((await submitQuiz(post({ quizId: quiz.id }, user.id))).status, 400);
});

test("the lesson list describes each lesson without sending its text", async () => {
  const user = await addUser();
  const words = Array(400).fill("word").join(" ");
  const lesson = await db.lesson.create({ data: { title: "Risk", category: "BEGINNER", content: `# Risk\n\nWhat you *could* lose.\n\n${words}` } });
  await db.completedLesson.create({ data: { userId: user.id, lessonId: lesson.id } });
  assert.deepEqual(await (await listLessons(get("/api/lessons", user.id))).json(), [
    { id: lesson.id, title: "Risk", category: "BEGINNER", summary: "What you could lose.", minutes: 2, completed: true },
  ]);
});

test("completing a lesson twice pays its 10 points once", async () => {
  const user = await addUser();
  const lesson = await db.lesson.create({ data: { title: "What is the Stock Market?" } });
  const complete = (id: string) => completeLesson(post({}, user.id), { params: Promise.resolve({ id }) });

  assert.equal((await (await complete(String(lesson.id))).json()).pointsEarned, 10);
  assert.equal((await (await complete(String(lesson.id))).json()).pointsEarned, 0);
  assert.equal(db.user.rows[0].totalPoints, 10);

  assert.equal((await complete("99")).status, 404);
  assert.equal((await complete("abc")).status, 400);
});
