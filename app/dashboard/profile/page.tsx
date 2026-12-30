"use client";

import Link from "next/link";
import { Figures, Loading, PageHead, Section } from "@/components/app/parts";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatDate, formatWholeINR } from "@/lib/format";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { data } = useApi("dashboard", api.dashboard);
  const { data: certificates } = useApi("certificates", api.certificates);
  if (!user) return <Loading />;

  const rows = [
    ["Name", user.name || "Not set"],
    ["Email", user.email],
    ["Member since", data ? formatDate(data.user.memberSince) : "…"],
  ];

  return (
    <>
      <PageHead title={user.name || "Profile"} action={<button onClick={logout} className="btn-line">Log out</button>} />
      <Figures items={[
        { label: "Points", value: user.totalPoints.toLocaleString("en-IN"), note: "From lessons, quizzes and challenges" },
        { label: "Lessons", value: data ? `${data.stats.lessonsCompleted} of 30` : "…", note: <Link href="/dashboard/lessons" className="link">Carry on reading</Link> },
        { label: "Certificates", value: certificates ? certificates.length : "…", note: <Link href="/dashboard/certificates" className="link">See them all</Link> },
        { label: "Cash", value: formatWholeINR(user.virtualBalance), note: "Practice money. It can't be withdrawn." },
      ]} />
      <Section title="Account" className="max-w-2xl">
        <dl>
          {rows.map(([name, value]) => (
            <div key={name} className="grid grid-cols-[9rem_1fr] gap-6 border-t border-line py-4"><dt className="text-soft">{name}</dt><dd className="break-words font-medium">{value}</dd></div>
          ))}
        </dl>
        <p className="mt-5 text-[15px] leading-relaxed text-soft">Your name and scores can appear on the leaderboard. To correct or delete your data, <Link href="/contact" className="link">write to us</Link>.</p>
      </Section>
    </>
  );
}
