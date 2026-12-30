import { addUser, db, post, resetDb } from "./support/fake-db";
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { POST as completeLesson } from "@/app/api/lessons/[id]/complete/route";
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
        options: [
          { id: id * 10, isCorrect: true },
          { id: id * 10 + 1, isCorrect: false },
        ],
      })),
    },
  });

test("reaching the passing score earns 100 points and a certificate", async () => {
  const user = await addUser();
  const quiz = await addQuiz();

  const res = await submitQuiz(post({ quizId: quiz.id, answers: { 1: 10, 2: 20, 3: 31 } }, user.id));
  const body = await res.json();

  assert.equal(body.score, 2);
  assert.equal(body.passed, true);
  assert.equal(db.user.rows[0].totalPoints, 100);
  assert.equal(db.certificate.rows[0].certificateId, body.certificateId);
  assert.equal(db.certificate.rows[0].userId, user.id);
});

test("a failed quiz is recorded but earns nothing", async () => {
  const user = await addUser();
  const quiz = await addQuiz();

  const res = await submitQuiz(post({ quizId: quiz.id, answers: { 1: 10, 2: 21 } }, user.id));

  assert.deepEqual(await res.json(), { score: 1, passed: false });
  assert.equal(db.quizAttempt.rows.length, 1);
  assert.equal(db.user.rows[0].totalPoints, 0);
  assert.equal(db.certificate.rows.length, 0);
});

test("quizzes need a signed-in user and an existing quiz", async () => {
  const user = await addUser();
  assert.equal((await submitQuiz(post({ quizId: 1, answers: {} }))).status, 401);
  assert.equal((await submitQuiz(post({ quizId: 99, answers: {} }, user.id))).status, 404);
});

test("completing a lesson twice pays its 10 points once", async () => {
  const user = await addUser();
  const lesson = await db.lesson.create({ data: { title: "What is the Stock Market?" } });
  const complete = (id: string) => completeLesson(post({}, user.id), { params: Promise.resolve({ id }) });

  assert.equal((await (await complete(String(lesson.id))).json()).pointsEarned, 10);
  assert.equal((await complete(String(lesson.id))).status, 200);
  assert.equal(db.completedLesson.rows.length, 1);
  assert.equal(db.user.rows[0].totalPoints, 10);

  assert.equal((await complete("99")).status, 404);
  assert.equal((await complete("abc")).status, 400);
});
