"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Loading, PageHead, Problem } from "@/components/app/parts";
import { Bar } from "@/components/trade/bar";
import { useApi } from "@/hooks/use-api";
import { useToast } from "@/hooks/use-toast";
import { api, type Challenge } from "@/lib/api";
import { titleCase } from "@/lib/format";

/** Where each challenge is played, and what it teaches. */
const ABOUT: Record<string, { href: string; why: string }> = {
  "First Trade": { href: "/dashboard/stocks", why: "The first order is the hardest. Make it a small one." },
  "Knowledge Seeker": { href: "/dashboard/lessons", why: "Five lessons cover shares, orders, quotes and risk." },
  "Portfolio Builder": { href: "/dashboard/stocks", why: "Five companies from different sectors swing less than one." },
  "Consistent Investor": { href: "/dashboard/stocks", why: "Every trade has a cost. Watch what ten of them add up to." },
  "Quiz Master": { href: "/dashboard/quiz", why: "Passing shows that you can use the idea, not just read it." },
  "Profit Maker": { href: "/dashboard/portfolio", why: "Harder than it sounds. Check how much risk it took to get there." },
};

export default function ChallengesPage() {
  const { data: challenges, error, loading, reload } = useApi("challenges", api.challenges.list);
  const [joining, setJoining] = useState<number | null>(null);
  const toast = useToast();

  if (loading && !challenges) return <Loading rows={5} />;
  if (!challenges) return <Problem message={error} retry={reload} />;

  const join = async (challenge: Challenge) => {
    setJoining(challenge.id);
    try {
      await api.challenges.start(challenge.id);
      reload();
    } catch (cause) {
      toast.error("You have not joined yet", cause instanceof Error ? cause.message : undefined);
    } finally {
      setJoining(null);
    }
  };

  const done = challenges.filter((c) => c.userProgress?.status === "COMPLETED");
  const order = { EASY: 0, MEDIUM: 1, HARD: 2 };

  return (
    <>
      <PageHead title="Challenges">
        {done.length ? `${done.length} of ${challenges.length} done, for ${done.reduce((sum, c) => sum + c.rewardPoints, 0)} points.` : "Join one and it keeps count for you while you trade and learn."}
      </PageHead>
      <ul className="border-t border-ink/80">
        {[...challenges].sort((a, b) => order[a.difficulty] - order[b.difficulty] || a.rewardPoints - b.rewardPoints).map((challenge) => {
          const progress = challenge.userProgress?.progress ?? 0;
          const complete = challenge.userProgress?.status === "COMPLETED";
          const about = ABOUT[challenge.title] ?? { href: "/dashboard", why: "" };
          return (
            <li key={challenge.id} className="grid items-center gap-x-12 gap-y-4 border-b border-line py-7 md:grid-cols-[1fr_16rem_8rem]">
              <div>
                <p className="text-sm text-soft">{titleCase(challenge.difficulty)}, {challenge.rewardPoints} points</p>
                <h2 className="mt-1 text-[1.4rem] font-semibold leading-tight tracking-[-0.035em]">{challenge.goalDescription}</h2>
                <p className="mt-1.5 leading-relaxed text-soft">{about.why}</p>
              </div>
              <div>
                {challenge.userProgress && (
                  <>
                    <div className="mb-2 flex justify-between text-sm"><span className="text-soft">Progress</span><span className="font-medium tabular-nums">{Math.floor(progress)}%</span></div>
                    <Bar value={progress / 100} />
                  </>
                )}
              </div>
              <div className="md:text-right">
                {complete ? <span className="inline-flex items-center gap-1.5 text-[15px] text-brand"><Check className="h-4 w-4" aria-hidden /> Done</span>
                  : challenge.userProgress ? <Link href={about.href} className="link">Carry on</Link>
                    : <button onClick={() => join(challenge)} disabled={joining === challenge.id} className="btn-line">{joining === challenge.id ? "Joining" : "Join"}</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
