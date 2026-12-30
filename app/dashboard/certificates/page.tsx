"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Loading, PageHead, Problem, Section } from "@/components/app/parts";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";

const COURSES = [
  { title: "Varsity", by: "Zerodha", about: "Indian markets from the first share to options, in depth.", level: "Beginner to advanced", url: "https://zerodha.com/varsity/" },
  { title: "Finance and capital markets", by: "Khan Academy", about: "Interest, bonds, shares and options in short videos.", level: "Beginner", url: "https://www.khanacademy.org/economics-finance-domain/core-finance" },
  { title: "Financial Markets", by: "Yale, on Coursera", about: "How markets manage risk, taught by Robert Shiller.", level: "Beginner", url: "https://www.coursera.org/learn/financial-markets-global" },
  { title: "Financial Accounting Fundamentals", by: "University of Virginia, on Coursera", about: "Read and build the three financial statements.", level: "Beginner", url: "https://www.coursera.org/learn/uva-darden-financial-accounting" },
  { title: "Introduction to Corporate Finance", by: "Corporate Finance Institute", about: "Time value of money, capital and company valuation.", level: "Beginner", url: "https://corporatefinanceinstitute.com/course/introduction-to-corporate-finance/" },
  { title: "Investment Management", by: "University of Geneva, on Coursera", about: "Building and managing a portfolio, over several courses.", level: "Intermediate", url: "https://www.coursera.org/specializations/investment-management" },
  { title: "Economics of Money and Banking", by: "Columbia, on Coursera", about: "How banks, central banks and dealers make money move.", level: "Advanced", url: "https://www.coursera.org/learn/money-banking" },
];

export default function CertificatesPage() {
  const { data: earned, error, loading, reload } = useApi("certificates", api.certificates);

  return (
    <>
      <PageHead title="Certificates">You earn one the first time you pass each quiz. Each has its own link to share or print.</PageHead>

      {loading && !earned ? <Loading rows={1} /> : !earned ? <Problem message={error} retry={reload} /> : earned.length ? (
        <ul className="border-t border-ink/80">
          {earned.map((item) => (
            <li key={item.id}>
              <Link href={`/certificates/${item.certificateId}`} className="group flex flex-wrap items-baseline justify-between gap-x-10 gap-y-1 border-b border-line py-6 transition-colors hover:bg-inset">
                <span className="text-[1.4rem] font-semibold leading-tight tracking-[-0.035em]">{item.name}</span>
                <span className="flex items-baseline gap-8 text-[15px]"><span className="text-soft">{formatDate(item.dateIssued)}</span><span className="text-brand underline-offset-4 group-hover:underline">Open</span></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-5 border-y border-ink/80 py-7">
          <p className="text-[1.4rem] font-semibold tracking-[-0.035em]">None yet</p>
          <Link href="/dashboard/quiz" className="btn-primary">Take a quiz</Link>
        </div>
      )}

      <Section title="Courses elsewhere" note="Good places to go deeper. Papertide has no link with any of them, so check the price and terms on their site.">
        <ul>
          {COURSES.map((course) => (
            <li key={course.url}>
              <a href={course.url} target="_blank" rel="noopener noreferrer" className="group grid items-baseline gap-x-10 gap-y-1 border-t border-line py-4 transition-colors hover:bg-inset lg:grid-cols-[22rem_1fr_11rem]">
                <span><span className="font-medium">{course.title} <ArrowUpRight className="inline h-4 w-4 text-soft transition-colors group-hover:text-brand" aria-hidden /></span><span className="block text-sm text-soft">{course.by}</span></span>
                <span className="text-[15px] leading-relaxed text-soft">{course.about}</span>
                <span className="text-sm text-soft lg:text-right">{course.level}</span>
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
