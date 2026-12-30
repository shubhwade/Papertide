"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { Loading, PageHead, Problem } from "@/components/app/parts";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { titleCase } from "@/lib/format";

export default function QuizzesPage() {
  const { data: quizzes, error, loading, reload } = useApi("quizzes", api.quiz.list);
  if (loading && !quizzes) return <Loading />;
  if (!quizzes) return <Problem message={error} retry={reload} />;

  const passed = quizzes.filter((quiz) => quiz.passed).length;

  return (
    <>
      <PageHead title="Quizzes">
        {passed ? `You have passed ${passed} of ${quizzes.length}.` : "The first time you pass one, you earn 100 points and a certificate."} Retake them as often as you like.
      </PageHead>
      <ul className="border-t border-ink/80">
        {quizzes.map((quiz) => (
          <li key={quiz.id}>
            <Link href={`/dashboard/quiz/${quiz.id}`} className="group grid items-baseline gap-x-10 gap-y-1.5 border-b border-line py-6 transition-colors hover:bg-inset md:grid-cols-[1fr_15rem_9rem]">
              <span>
                <span className="block text-[1.4rem] font-semibold leading-tight tracking-[-0.035em]">{quiz.title.replace(/ Quiz$/, "")}</span>
                <span className="mt-1.5 block text-[15px] text-soft">{titleCase(quiz.category)}, {quiz.questionCount} questions, {quiz.passingScore} right to pass</span>
              </span>
              <span className="text-[15px] text-soft">
                {quiz.lastScore === undefined ? "Not tried yet" : <>Last time <span className="font-medium tabular-nums text-ink">{quiz.lastScore} of {quiz.questionCount}</span></>}
              </span>
              <span className="flex items-center gap-1.5 text-[15px] text-brand md:justify-end">
                {quiz.passed ? <><Check className="h-4 w-4" aria-hidden /> Passed</> : <span className="underline-offset-4 group-hover:underline">Start</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
