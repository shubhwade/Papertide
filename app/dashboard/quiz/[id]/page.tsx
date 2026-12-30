"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, X } from "lucide-react";
import { Loading, Problem } from "@/components/app/parts";
import { useApi } from "@/hooks/use-api";
import { api, type QuizResult } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { titleCase } from "@/lib/format";
import { shuffled } from "@/lib/shuffle";
import { cn } from "@/lib/utils";

export default function QuizPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { data: quiz, error: loadError, loading, reload } = useApi(`quiz:${id}`, () => api.quiz.get(id));
  const [chosen, setChosen] = useState<Record<number, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [round, setRound] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const { refreshUser } = useAuth();

  // A new order each round, so the answer can't be learned by its place.
  const questions = useMemo(
    () => quiz?.questions.map((q) => ({ ...q, options: shuffled(q.options, q.id * 31 + round) })) ?? [],
    [quiz, round]
  );

  if (loading) return <Loading />;
  if (!quiz) return <Problem message={loadError} retry={reload} />;

  const total = questions.length;
  const answered = Object.keys(chosen).length;

  const submit = async () => {
    setSending(true);
    setError("");
    try {
      setResult(await api.quiz.submit(quiz.id, chosen));
      void refreshUser();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your answers were not sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const again = () => {
    setChosen({});
    setResult(null);
    setRound((r) => r + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="max-w-[46rem]">
      <p className="text-[15px] text-soft"><Link href="/dashboard/quiz" className="link">Quizzes</Link><span className="mx-2">/</span>{titleCase(quiz.category)}</p>
      <h1 className="mt-4 text-[2.3rem] font-semibold leading-[1.03] tracking-[-0.045em] sm:text-[3.2rem]">{quiz.title.replace(/ Quiz$/, "")}</h1>

      {result ? (
        <div role="status" className={cn("mt-8 border-l-2 pl-6", result.passed ? "border-gain" : "border-accent")}>
          <p className="text-[2.6rem] font-semibold leading-none tracking-[-0.05em] tabular-nums">{result.score} of {total}</p>
          <p className="mt-3 text-[17px] leading-relaxed text-soft">
            {result.passed
              ? `You passed.${result.pointsEarned ? ` That earned you ${result.pointsEarned} points.` : ""}`
              : `You need ${quiz.passingScore} to pass. Read the notes below, then try again.`}
          </p>
          {result.certificateId && <Link href={`/certificates/${result.certificateId}`} className="link mt-3 inline-block">See your certificate</Link>}
        </div>
      ) : (
        <p className="mt-4 text-[17px] text-soft">{total} questions. Get {quiz.passingScore} right to pass.</p>
      )}

      <ol className="mt-12 space-y-14">
        {questions.map((question, index) => {
          const review = result?.review.find((item) => item.questionId === question.id);
          return (
            <li key={question.id} className="border-t border-ink/80 pt-5">
              <fieldset disabled={Boolean(result)}>
                <legend className="contents">
                  <span className="block text-sm tabular-nums text-soft">Question {index + 1}</span>
                  <span className="mt-1.5 block text-[1.3rem] font-semibold leading-snug tracking-[-0.025em]">{question.prompt}</span>
                </legend>
                <div className="mt-4">
                  {question.options.map((option) => {
                    const picked = chosen[question.id] === option.id;
                    const right = review?.correctOptionId === option.id;
                    const wrong = Boolean(review) && picked && !right;
                    return (
                      <label key={option.id} className={cn("flex cursor-pointer items-start gap-4 border-b border-line py-3.5 text-[17px] leading-relaxed transition-colors", !result && "hover:bg-inset", result && "cursor-default", review && !right && !wrong && "text-soft", picked && !result && "text-brand")}>
                        <input
                          type="radio" name={`q${question.id}`} checked={picked}
                          onChange={() => setChosen((old) => ({ ...old, [question.id]: option.id }))}
                          className="mt-[7px] h-4 w-4 shrink-0 accent-[rgb(var(--brand))]"
                        />
                        <span className={cn("flex-1", (right || (picked && !result)) && "font-medium")}>{option.text}</span>
                        {right && <span className="flex shrink-0 items-center gap-1 text-[15px] text-gain"><Check className="h-4 w-4" aria-hidden /> Right</span>}
                        {wrong && <span className="flex shrink-0 items-center gap-1 text-[15px] text-loss"><X className="h-4 w-4" aria-hidden /> Yours</span>}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              {review?.explanation && <p className="mt-4 border-l-2 border-brand pl-5 leading-relaxed text-soft">{review.explanation}</p>}
            </li>
          );
        })}
      </ol>

      {error && <p role="alert" className="mt-8 text-loss">{error}</p>}

      <div className={cn("z-10 mt-12 flex items-center justify-between gap-6 border-t border-ink/80 bg-ground py-4", !result && "sticky bottom-0")}>
        {result ? (
          <><Link href="/dashboard/quiz" className="link">All quizzes</Link><button onClick={again} className="btn-primary">{result.passed ? "Take it again" : "Try again"}</button></>
        ) : (
          <><span className="text-[15px] tabular-nums text-soft">{answered} of {total} answered</span><button onClick={submit} disabled={sending || answered < total} className="btn-primary">{sending ? "Checking" : "Check my answers"}</button></>
        )}
      </div>
    </div>
  );
}
