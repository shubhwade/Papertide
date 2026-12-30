"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check } from "lucide-react";
import { Loading, Problem } from "@/components/app/parts";
import { practiceFor } from "@/components/labs/catalog";
import { RichText } from "@/components/lesson/rich-text";
import { useApi } from "@/hooks/use-api";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { titleCase } from "@/lib/format";
import { readingMinutes } from "@/lib/lesson";

/** Quizzes cover some lessons only. */
const QUIZ_FOR: Record<string, string> = {
  "What is the Stock Market?": "Stock Market Basics Quiz",
  "Understanding Stocks & Shares": "Stocks & Shares Quiz",
  "How to Buy & Sell Stocks": "Buying & Selling Stocks Quiz",
  "Introduction to Technical Analysis": "Technical Analysis Quiz",
  "Futures Trading": "Futures Trading Quiz",
};

export default function LessonPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { data, error, loading, reload } = useApi(`lesson:${id}`, () => Promise.all([api.lessons.get(id), api.lessons.list(), api.quiz.list()]));
  const [finished, setFinished] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const { refreshUser } = useAuth();

  if (loading) return <Loading />;
  if (!data) return <Problem message={error} retry={reload} />;

  const [lesson, all, quizzes] = data;
  const at = all.findIndex((item) => item.id === id);
  const next = all[at + 1];
  const previous = all[at - 1];
  const done = finished === id || Boolean(all[at]?.completed);
  const practice = practiceFor(lesson.title);
  const quiz = quizzes.find((item) => item.title === QUIZ_FOR[lesson.title]);

  const finish = async () => {
    setSaving(true);
    try {
      const { pointsEarned } = await api.lessons.complete(id);
      setFinished(id);
      void refreshUser();
      if (pointsEarned) toast.success("Lesson done", `You earned ${pointsEarned} points.`);
    } catch (cause) {
      toast.error("That was not saved", cause instanceof Error ? cause.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-x-16 gap-y-12 xl:grid-cols-[minmax(0,44rem)_minmax(0,1fr)]">
      <article>
        <p className="text-[15px] text-soft">
          <Link href="/dashboard/lessons" className="link">Lessons</Link>
          <span className="mx-2">/</span>{titleCase(lesson.category)}, {readingMinutes(lesson.content)} min read
        </p>
        <h1 className="mt-4 text-[2.3rem] font-semibold leading-[1.03] tracking-[-0.045em] sm:text-[3.2rem]">{lesson.title}</h1>
        <RichText source={lesson.content} title={lesson.title} className="mt-8" />

        <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-ink/80 pt-6">
          {done
            ? <span className="flex h-11 items-center gap-2 font-medium"><Check className="h-5 w-5 text-brand" aria-hidden /> Done</span>
            : <button onClick={finish} disabled={saving} className="btn-primary">{saving ? "Saving" : "I've read this"}</button>}
          {quiz && <Link href={`/dashboard/quiz/${quiz.id}`} className="link">Take the quiz</Link>}
        </div>

        <nav aria-label="Other lessons" className="mt-10 grid gap-6 sm:grid-cols-2">
          {previous ? <Link href={`/dashboard/lessons/${previous.id}`} className="group"><span className="block text-sm text-soft">Previous</span><span className="font-medium underline-offset-4 group-hover:underline">{previous.title}</span></Link> : <span />}
          {next && <Link href={`/dashboard/lessons/${next.id}`} className="group sm:text-right"><span className="block text-sm text-soft">Next</span><span className="font-medium underline-offset-4 group-hover:underline">{next.title}</span></Link>}
        </nav>
      </article>

      <aside className="xl:sticky xl:top-28 xl:self-start">
        <Link href={practice.href} className="group block max-w-sm border-l-2 border-accent pl-6">
          <span className="text-[15px] text-accent">Try it yourself</span>
          <span className="mt-1.5 block text-[1.5rem] font-semibold leading-tight tracking-[-0.035em]">{practice.title}</span>
          <span className="mt-2 block leading-relaxed text-soft">{practice.text}</span>
          <span className="mt-4 block text-[15px] font-medium text-brand underline-offset-4 group-hover:underline">Open</span>
        </Link>
      </aside>
    </div>
  );
}
