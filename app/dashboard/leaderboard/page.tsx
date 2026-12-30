"use client";

import { useState } from "react";
import { Choice, Loading, PageHead, Problem, Signed } from "@/components/app/parts";
import { useApi } from "@/hooks/use-api";
import { api, type LeaderboardType } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatPercent, formatWholeINR } from "@/lib/format";
import { STARTING_BALANCE } from "@/lib/portfolio";
import { cn } from "@/lib/utils";

const TABS: { value: LeaderboardType; label: string; column: string; note: string }[] = [
  { value: "portfolio", label: "Account value", column: "Worth", note: "Everyone starts with ₹1,00,000. A big number can come from skill, luck or a lot of risk, and this list can't tell you which." },
  { value: "points", label: "Points", column: "Points", note: "From lessons, quizzes and challenges." },
  { value: "challenges", label: "Challenges", column: "Finished", note: "How many challenges each person has finished." },
];

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<LeaderboardType>("portfolio");
  const { data, error, loading, reload } = useApi(`leaderboard:${tab}`, () => api.leaderboard(tab));
  const current = TABS.find((item) => item.value === tab)!;
  const me = data?.find((row) => row.id === user?.id);

  return (
    <>
      <PageHead title="Leaderboard">{!loading && me && data!.length > 1 ? `You are number ${me.rank} of ${data!.length}.` : current.note}</PageHead>
      <Choice label="Rank by" value={tab} onChange={setTab} options={TABS} />
      {loading ? <Loading /> : !data ? <Problem message={error} retry={reload} /> : data.length === 0 ? (
        <p className="border-t border-ink/80 pt-6 text-lg text-soft">Nobody is on this list yet.</p>
      ) : (
        <div>
          <table className="table-plain w-full">
            <thead><tr><th className="w-16">Rank</th><th>Name</th><th className="num">{current.column}</th>{tab === "portfolio" && <th className="num">Since the start</th>}</tr></thead>
            <tbody>
              {data.map((row) => {
                const mine = row.id === user?.id;
                return (
                  <tr key={row.id} className={cn(mine && "bg-brand/[0.06]")} aria-current={mine || undefined}>
                    <td className={cn("tabular-nums", row.rank <= 3 ? "text-[1.35rem] font-semibold tracking-[-0.03em]" : "text-soft")}>{row.rank}</td>
                    <td className="w-full max-w-0 truncate font-medium">{row.name}{mine && <span className="ml-2 text-brand">You</span>}</td>
                    <td className="num font-medium">{tab === "portfolio" ? formatWholeINR(row.score) : row.score.toLocaleString("en-IN")}</td>
                    {tab === "portfolio" && <td className="num"><Signed value={Math.round((row.score / STARTING_BALANCE - 1) * 1000) / 1000} format={(v) => formatPercent(v)} /></td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {me && data.length > 1 && <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-soft">{current.note}</p>}
        </div>
      )}
    </>
  );
}
