"use client";

import { useState } from "react";
import { Section, Slider } from "@/components/app/parts";
import { Bar } from "@/components/trade/bar";
import { formatINR, formatPercent, formatWholeINR } from "@/lib/format";
import { companyValue, impliedGrowth } from "@/lib/labs";
import { Answer, Bench, Grid, NumberField } from "./frame";

const crore = (v: number) => `₹${Math.round(v).toLocaleString("en-IN")} crore`;

export function CompanyValueLab() {
  const [m, setM] = useState({ cashFlow: 1000, growth: 12, lastingGrowth: 5, discount: 12, years: 10, netDebt: 2000, shares: 50 });
  const [price, setPrice] = useState(500);
  const set = (next: Partial<typeof m>) => setM((old) => ({ ...old, ...next }));
  const model = { ...m, growth: m.growth / 100, lastingGrowth: m.lastingGrowth / 100, discount: m.discount / 100, shares: Math.max(m.shares, 1) };
  const v = companyValue(model);
  const implied = impliedGrowth(model, price);
  const gap = v.perShare / price - 1;
  const tallest = Math.max(...v.flows.map((f) => f.amount));
  const growths = [-4, -2, 0, 2, 4].map((d) => m.growth + d);
  const discounts = [-2, -1, 0, 1, 2].map((d) => m.discount + d);
  const table = discounts.map((d) => ({ name: `${d}%`, values: growths.map((g) => companyValue({ ...model, growth: g / 100, discount: d / 100 }).perShare) }));
  const all = table.flatMap((r) => r.values).filter(Number.isFinite);
  const [low, high] = [Math.min(...all), Math.max(...all)];

  return (
    <Bench controls={<>
      <NumberField label="Free cash flow last year" value={m.cashFlow} onChange={(cashFlow) => set({ cashFlow })} prefix="₹" suffix="crore" max={1e7} />
      <Slider label={`Growth for ${m.years} years`} value={m.growth} min={-10} max={30} step={1} onChange={(growth) => set({ growth })} format={(x) => `${x}%`} />
      <Slider label="Forecast length" value={m.years} min={3} max={20} step={1} onChange={(years) => set({ years })} format={(x) => `${x} years`} />
      <Slider label="Growth for ever after" value={m.lastingGrowth} min={0} max={8} step={0.5} onChange={(lastingGrowth) => set({ lastingGrowth })} format={(x) => `${x}%`} hint="Faster than the economy can't last for ever." />
      <Slider label="Return you demand" value={m.discount} min={8} max={20} step={0.5} onChange={(discount) => set({ discount })} format={(x) => `${x}%`} hint="The discount rate. Riskier business, higher rate." />
      <NumberField label="Debt minus cash" value={m.netDebt} onChange={(netDebt) => set({ netDebt })} prefix="₹" suffix="crore" max={1e7} />
      <NumberField label="Shares" value={m.shares} onChange={(shares) => set({ shares })} suffix="crore" max={1e5} />
      <NumberField label="Price today" value={price} onChange={setPrice} prefix="₹" max={1e7} />
    </>}>
      {v.valid ? (
        <Answer label="Worth on these assumptions" value={`${formatWholeINR(v.perShare)} a share`}>
          {price > 0 && <>At {formatINR(price)} the share looks <strong>{formatPercent(Math.abs(gap), 0)} {gap >= 0 ? "cheaper" : "dearer"}</strong> than that. {implied !== null ? <>Turned around: today&apos;s price is right if cash grows <strong>{formatPercent(implied)} a year</strong>. Ask whether you believe that number.</> : "No growth rate from −50% to 100% explains today's price."}</>}
        </Answer>
      ) : <Answer label="No answer" value="Growth is too high">A business that grows for ever as fast as you discount it would be worth an infinite amount. Lower the lasting growth.</Answer>}

      {v.valid && <>
        <Section title="Where the value comes from" note="Money that arrives later is worth less today. The outline is the cash each year, and the solid part is its value now.">
          <div className="flex h-52 items-end gap-1.5" role="img" aria-label="Cash flow for each forecast year and its value today">
            {v.flows.map((f) => (
              <div key={f.year} className="group relative flex h-full flex-1 flex-col justify-end" title={`Year ${f.year}: ${crore(f.amount)}, worth ${crore(f.today)} today`}>
                <div className="relative border border-b-0 border-c1/50" style={{ height: `${(f.amount / tallest) * 88}%` }}><div className="absolute inset-x-0 bottom-0 bg-c1" style={{ height: `${(f.today / f.amount) * 100}%` }} /></div>
                <span className="mt-1.5 text-center text-xs text-soft">{f.year}</span>
              </div>
            ))}
          </div>
          <div className="mt-8 max-w-3xl space-y-3">
            {[{ name: `The ${m.years} forecast years`, value: v.forecast }, { name: "Everything after that", value: v.later }].map((part) => (
              <div key={part.name} className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1.5 sm:grid-cols-[13rem_1fr_9rem]"><span>{part.name}</span><Bar value={part.value / v.business} className="order-last col-span-2 sm:order-none sm:col-span-1" /><span className="text-right tabular-nums">{crore(part.value)}</span></div>
            ))}
            <p className="pt-2 leading-relaxed text-soft">{formatPercent(v.laterShare, 0)} of the value lies beyond the forecast, in years nobody can see. That is the weak point of every valuation like this one.</p>
          </div>
        </Section>
        <Section title="How sure can you be?" note="Value per share as growth and your demanded return change by a little. Your own case is outlined.">
          <Grid corner="Return demanded" columns={growths.map((g) => `${g}% growth`)} rows={table} here={[2, 2]} format={(x) => (Number.isFinite(x) ? formatWholeINR(x) : "–")} shade={(x) => (x - low) / (high - low || 1)} />
          <p className="mt-4 max-w-3xl leading-relaxed text-soft">The answer runs from {formatWholeINR(low)} to {formatWholeINR(high)} on small changes. This is why careful investors ask for a margin of safety instead of trusting one number.</p>
        </Section>
      </>}
    </Bench>
  );
}
