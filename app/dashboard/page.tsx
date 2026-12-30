"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Choice, Figures, Loading, PageHead, Problem, Section, Signed } from "@/components/app/parts";
import { LineChart } from "@/components/charts/line-chart";
import { useAccount } from "@/hooks/use-account";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { formatDate, formatDay, formatINR, formatPercent, formatLoss, formatWholeINR } from "@/lib/format";
import { insightsFor } from "@/lib/insights";
import { INDEX_NAME } from "@/lib/market";

const LESSONS = 30;
const RANGES = [
  { value: 31, label: "1 month" },
  { value: 92, label: "3 months" },
  { value: 100_000, label: "All" },
];

export default function OverviewPage() {
  const { data, error, reload } = useApi("dashboard", api.dashboard);
  const { data: history } = useApi("history", api.history);
  const { account, risk, quotes } = useAccount();
  const [range, setRange] = useState(100_000);

  const shown = useMemo(() => {
    const points = history?.points.slice(-range) ?? [];
    // Both lines start together at the left edge, whichever range is chosen.
    const scale = points.length ? points[0].value / points[0].index : 1;
    return points.map((p) => ({ ...p, index: p.index * scale }));
  }, [history, range]);

  if (error && !data) return <Problem message={error} retry={reload} />;
  if (!data || !account) return <Loading />;

  const first = data.user.name?.split(" ")[0];
  const started = data.recentTransactions.length > 0;
  const today = account.holdings.reduce((sum, h) => {
    const quote = quotes.find((q) => q.symbol === h.symbol);
    return sum + (quote ? quote.change * h.quantity : 0);
  }, 0);
  const lead = shown.length > 1 ? shown.at(-1)!.value / shown[0].value - shown.at(-1)!.index / shown[0].index : null;

  const next =
    data.stats.lessonsCompleted === 0
      ? { href: "/dashboard/lessons", label: "Start the first lesson", text: "What a stock market is, in two minutes." }
      : !started
        ? { href: "/dashboard/stocks", label: "Make your first trade", text: "Pick a company you know and buy a little." }
        : data.stats.lessonsCompleted < LESSONS
          ? { href: "/dashboard/lessons", label: "Next lesson", text: `You have finished ${data.stats.lessonsCompleted} of ${LESSONS}.` }
          : { href: "/dashboard/labs", label: "Open the labs", text: "Every lesson is done. Now take the models apart." };

  return (
    <>
      <PageHead
        title={first ? `Hello, ${first}` : "Overview"}
        action={<div className="flex items-center gap-5"><span className="hidden text-[15px] text-soft sm:inline">{next.text}</span><Link href={next.href} className="btn-primary">{next.label}</Link></div>}
      />

      <section>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <div className="text-[15px] text-soft">Your account is worth</div>
            <div className="mt-1.5 text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-none tracking-[-0.055em] tabular-nums">{formatINR(account.totalValue)}</div>
            <div className="mt-3 flex flex-wrap gap-x-5 text-[15px]">
              <span><Signed value={account.pnl} format={formatWholeINR} className="font-medium" /> <span className="text-soft">since you started</span></span>
              <span><Signed value={today} format={formatWholeINR} className="font-medium" /> <span className="text-soft">today</span></span>
            </div>
          </div>
          {started && <Choice label="Time range" value={range} options={RANGES} onChange={setRange} />}
        </div>

        {started ? (
          shown.length > 1 && (
            <div className="mt-8">
              <LineChart
                x={shown.map((p) => p.time)}
                series={[
                  { name: "Your account", color: "rgb(var(--c1))", values: shown.map((p) => p.value), width: 2.25, fill: true },
                  { name: `Same money in ${INDEX_NAME}`, color: "rgb(var(--c2))", values: shown.map((p) => p.index), width: 1.75 },
                ]}
                height={320}
                formatX={formatDay}
                formatXFull={formatDate}
                formatY={formatWholeINR}
                label="Value of your account over time beside the same money in the market index"
              />
              {lead !== null && (
                <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-soft">
                  Over this time you are <span className="font-medium text-ink">{formatPercent(Math.abs(lead))} {lead >= 0 ? "ahead of" : "behind"} the market</span>. {INDEX_NAME} holds all 24 stocks in equal amounts, which takes no skill, so it is the line to beat.
                </p>
              )}
            </div>
          )
        ) : (
          <div className="mt-10 grid gap-x-12 gap-y-6 border-y border-line py-10 md:grid-cols-[1.2fr_1fr]">
            <p className="max-w-xl text-[1.7rem] font-medium leading-[1.2] tracking-[-0.035em]">You hold only cash, so nothing can go up or down yet.</p>
            <div>
              <p className="leading-relaxed text-soft">Choose a company you know and put about 5% of your money in it. The order page shows what it does to your account before you commit.</p>
              <Link href="/dashboard/stocks" className="btn-primary mt-5">See the market</Link>
            </div>
          </div>
        )}
      </section>

      {risk && (
        <>
          <Figures
            items={[
              { label: "Volatility", value: formatPercent(risk.volatility), note: "Usual size of a year's swing" },
              { label: "Beta", value: risk.beta.toFixed(2), note: "Move for each 1% in the market" },
              { label: "A bad day", value: formatLoss(risk.dayVar), note: "Or worse, about 1 day in 20" },
              { label: "Spread like", value: `${risk.effectiveHoldings.toFixed(1)} stocks`, note: `You hold ${risk.parts.length}` },
            ]}
          />
          <Section title="Worth knowing" note="Worked out from what you hold right now.">
            <ol className="grid gap-x-10 md:grid-cols-3">
              {insightsFor(risk, account.holdings).map((insight) => (
                <li key={insight.title} className="flex flex-col border-t border-line py-5 md:border-0 md:py-0">
                  <h3 className="text-[1.12rem] font-medium leading-snug tracking-[-0.02em]">{insight.title}</h3>
                  <p className="mb-4 mt-2 text-[15px] leading-relaxed text-soft">{insight.text}</p>
                  <Link href={insight.href} className="link mt-auto self-start text-[15px]">{insight.action}</Link>
                </li>
              ))}
            </ol>
          </Section>
        </>
      )}

      {started && (
        <div className="grid gap-x-14 gap-y-12 xl:grid-cols-[1.5fr_1fr]">
          <Section title="Holdings" action={<Link href="/dashboard/portfolio" className="link text-[15px]">Full portfolio</Link>}>
            {account.holdings.length ? (
              <div className="overflow-x-auto">
                <table className="table-plain">
                  <thead><tr><th>Stock</th><th className="num">Shares</th><th className="num">Value</th><th className="num">Today</th><th className="num">Gain</th></tr></thead>
                  <tbody>
                    {[...account.holdings].sort((a, b) => b.value - a.value).map((h) => (
                      <tr key={h.symbol}>
                        <td><Link href={`/dashboard/stocks/${h.symbol}`} className="font-medium underline-offset-4 hover:underline">{h.symbol}</Link></td>
                        <td className="num text-soft">{h.quantity}</td>
                        <td className="num">{formatWholeINR(h.value)}</td>
                        <td className="num"><Signed value={quotes.find((q) => q.symbol === h.symbol)?.changePercent ?? 0} format={(n) => `${n.toFixed(2)}%`} /></td>
                        <td className="num"><Signed value={h.pnlPercent} format={(n) => `${n.toFixed(1)}%`} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="text-soft">You have sold everything and hold only cash.</p>}
          </Section>
          <Section title="Latest orders">
            <ul>
              {data.recentTransactions.slice(0, 6).map((t) => (
                <li key={t.id} className="flex items-baseline justify-between gap-4 border-b border-line py-3 text-[15px]">
                  <span>{t.type === "BUY" ? "Bought" : "Sold"} {t.quantity} <span className="font-medium">{t.symbol}</span> <span className="text-soft">on {formatDay(t.timestamp)}</span></span>
                  <span className="tabular-nums">{formatWholeINR(t.total)}</span>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      )}
    </>
  );
}
