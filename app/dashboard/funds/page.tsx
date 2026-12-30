"use client";

import { Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHead, Section, Slider } from "@/components/app/parts";
import { LineChart } from "@/components/charts/line-chart";
import { formatAxisINR, formatShortINR, formatWholeINR } from "@/lib/format";
import { SIP_LIMITS, sipFutureValue } from "@/lib/sip";

type Fund = { id: number; name: string; monthly: number; gross: number; fee: number };

const COLOURS = ["rgb(var(--c1))", "rgb(var(--c2))", "rgb(var(--c3))", "rgb(var(--c2))"];
/** Yearly return left after the fee, in percent. */
const net = (fund: Fund) => ((1 + fund.gross / 100) * (1 - fund.fee / 100) - 1) * 100;

export default function ComparePage() {
  const [years, setYears] = useState(20);
  const [funds, setFunds] = useState<Fund[]>([
    { id: 0, name: "Index fund", monthly: 10_000, gross: 12, fee: 0.2 },
    { id: 1, name: "Active fund", monthly: 10_000, gross: 12, fee: 1.8 },
    { id: 2, name: "Fixed deposit", monthly: 10_000, gross: 6.5, fee: 0 },
  ]);
  const change = (id: number, next: Partial<Fund>) => setFunds((all) => all.map((f) => (f.id === id ? { ...f, ...next } : f)));

  const x = useMemo(() => Array.from({ length: years * 4 + 1 }, (_, i) => i * 3), [years]);
  const results = funds.map((fund) => {
    const value = sipFutureValue(fund.monthly, years * 12, net(fund));
    return { ...fund, value, paid: fund.monthly * years * 12, lost: fund.fee ? sipFutureValue(fund.monthly, years * 12, fund.gross) - value : 0 };
  });
  const best = Math.max(...results.map((r) => r.value));
  const dearest = [...results].sort((a, b) => b.lost - a.lost)[0];

  return (
    <>
      <PageHead title="Compare plans">Set the return and the fee for each plan. A small fee, taken every year, compounds just as growth does.</PageHead>
      <Section title="Plans" action={funds.length < 4 && (
        <button className="btn-line" onClick={() => setFunds((all) => [...all, { id: [0, 1, 2, 3].find((n) => all.every((f) => f.id !== n))!, name: `Plan ${all.length + 1}`, monthly: 10_000, gross: 10, fee: 1 }])}><Plus className="h-4 w-4" /> Add a plan</button>
      )}>
        <div className="grid gap-x-12 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
          {funds.map((fund) => (
            <div key={fund.id} className="space-y-3 border-t-[3px] pt-4" style={{ borderColor: COLOURS[fund.id] }}>
              <div className="flex gap-2">
                <input value={fund.name} maxLength={40} onChange={(e) => change(fund.id, { name: e.target.value })} aria-label="Plan name" className="field font-medium" />
                {funds.length > 1 && <button onClick={() => setFunds((all) => all.filter((f) => f.id !== fund.id))} aria-label={`Remove ${fund.name}`} className="flex h-11 w-9 shrink-0 items-center justify-center text-soft hover:text-ink"><X className="h-4 w-4" /></button>}
              </div>
              <label className="flex items-center justify-between gap-3 text-[15px]"><span className="text-soft">Each month, ₹</span>
                <input inputMode="numeric" value={fund.monthly ? fund.monthly.toLocaleString("en-IN") : ""} placeholder="0" onChange={(e) => change(fund.id, { monthly: Math.min(Number(e.target.value.replace(/\D/g, "")), SIP_LIMITS.maxAmount) })} className="field w-32 text-right tabular-nums" />
              </label>
              <Slider label="Return before fee" value={fund.gross} min={0} max={20} step={0.5} onChange={(gross) => change(fund.id, { gross })} format={(v) => `${v}%`} />
              <Slider label="Fee" value={fund.fee} min={0} max={3} step={0.05} onChange={(fee) => change(fund.id, { fee })} format={(v) => `${v.toFixed(2)}%`} />
            </div>
          ))}
        </div>
      </Section>

      <Section title={`After ${years} ${years === 1 ? "year" : "years"}`} action={<div className="w-full sm:w-72"><Slider label="Time" value={years} min={1} max={40} step={1} onChange={setYears} format={(v) => `${v} years`} /></div>}>
        <LineChart
          x={x}
          series={funds.map((fund) => ({ name: fund.name || "Unnamed", color: COLOURS[fund.id], width: 2.25, values: x.map((m) => sipFutureValue(fund.monthly, m, net(fund))) }))}
          include={[0]} height={360}
          formatX={(m) => (m === 0 ? "Now" : `${Math.round(m / 12)}y`)} formatXFull={(m) => (m === 0 ? "Now" : `After ${+(m / 12).toFixed(2)} years`)}
          formatY={formatShortINR} formatTick={formatAxisINR} legend
          label="Value of each plan over time, after fees"
        />
        <div className="mt-8 overflow-x-auto">
          <table className="table-plain">
            <thead><tr><th>Plan</th><th className="num">Paid in</th><th className="num">Return after fee</th><th className="num">Final value</th><th className="num">Lost to fees</th><th className="num">Behind the best</th></tr></thead>
            <tbody>{results.map((r) => (
              <tr key={r.id}><td className="font-medium"><span className="mr-2.5 inline-block h-2 w-4" style={{ background: COLOURS[r.id] }} />{r.name || "Unnamed"}</td><td className="num text-soft">{formatShortINR(r.paid)}</td><td className="num">{net(r).toFixed(2)}%</td><td className="num font-medium">{formatShortINR(r.value)}</td><td className="num">{formatShortINR(r.lost)}</td><td className="num text-soft">{r.value === best ? "Best" : formatShortINR(best - r.value)}</td></tr>
            ))}</tbody>
          </table>
        </div>
        {dearest.lost > 0 && dearest.monthly > 0 && (
          <p className="mt-5 max-w-3xl leading-relaxed text-soft"><span className="text-ink">The {dearest.fee.toFixed(2)}% fee on {dearest.name || "this plan"} takes {formatShortINR(dearest.lost)}.</span> That is {(dearest.lost / dearest.monthly / 12).toFixed(1)} years of your {formatWholeINR(dearest.monthly)} payments. A fund that charges more has to earn more every year just to draw level.</p>
        )}
        <p className="mt-3 text-sm text-soft">Smooth returns, before tax. The <a href="/dashboard/sip" className="link">SIP planner</a> shows how uneven the real path could be.</p>
      </Section>
    </>
  );
}
