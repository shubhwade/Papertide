"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Choice, Loading, PageHead, Problem, Section } from "@/components/app/parts";
import { useApi } from "@/hooks/use-api";
import { api, type Lesson } from "@/lib/api";
import { lessonSummary, readingMinutes } from "@/lib/lesson";

const LEVELS = [
  { value: "BEGINNER", label: "Beginner", note: "What you own when you own a share, and how to start." },
  { value: "INTERMEDIATE", label: "Intermediate", note: "How to judge a company, a price and a portfolio." },
  { value: "ADVANCED", label: "Advanced", note: "Futures, options, tax and trading systems." },
] as const;

export default function LessonsPage() {
  const [level, setLevel] = useState<"ALL" | Lesson["category"]>("ALL");
  const { data: lessons, error, loading, reload } = useApi("lessons", () => api.lessons.list());

  if (loading && !lessons) return <Loading rows={6} />;
  if (!lessons) return <Problem message={error} retry={reload} />;

  const done = lessons.filter((lesson) => lesson.completed).length;
  const next = lessons.find((lesson) => !lesson.completed);

  return (
    <>
      <PageHead title="Lessons">
        {done === 0 ? `${lessons.length} short lessons, from your first share to options.` : `You have finished ${done} of ${lessons.length}.`}
      </PageHead>

      {next && (
        <Link href={`/dashboard/lessons/${next.id}`} className="group block border-y border-ink/80 py-7">
          <span className="text-[15px] text-brand">{done ? "Next" : "Start here"}</span>
          <span className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <span className="text-[1.7rem] font-semibold leading-tight tracking-[-0.035em] underline-offset-[6px] group-hover:underline sm:text-[2.1rem]">{next.title}</span>
            <span className="text-soft">{readingMinutes(next.content)} min read</span>
          </span>
        </Link>
      )}

      <Choice label="Level" value={level} onChange={setLevel} options={[{ value: "ALL", label: "All" }, ...LEVELS]} />

      {LEVELS.filter((item) => level === "ALL" || level === item.value).map((item) => {
        const group = lessons.filter((lesson) => lesson.category === item.value);
        if (!group.length) return null;
        return (
          <Section key={item.value} title={item.label} note={item.note} action={<span className="text-[15px] tabular-nums text-soft">{group.filter((l) => l.completed).length} of {group.length} done</span>}>
            <ul>
              {group.map((lesson) => (
                <li key={lesson.id}>
                  <Link href={`/dashboard/lessons/${lesson.id}`} className="group grid grid-cols-[1fr_auto] items-baseline gap-x-8 gap-y-1 border-t border-line py-4 transition-colors hover:bg-inset lg:grid-cols-[19rem_1fr_7rem]">
                    <span className="text-[17px] font-medium tracking-[-0.015em]">{lesson.title}</span>
                    <span className="order-last col-span-2 line-clamp-2 text-[15px] leading-relaxed text-soft lg:order-none lg:col-span-1 lg:line-clamp-1">{lessonSummary(lesson.content)}</span>
                    <span className="flex items-center justify-end gap-1.5 text-sm text-soft">
                      {lesson.completed ? <><Check className="h-4 w-4 text-brand" aria-hidden /> Done</> : `${readingMinutes(lesson.content)} min`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        );
      })}
    </>
  );
}
