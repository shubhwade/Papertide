"use client";

import { useMemo, useState } from "react";
import { Choice, Figures, PageHead, Section, Slider } from "@/components/app/parts";
import { LineChart } from "@/components/charts/line-chart";
import { useApi } from "@/hooks/use-api";
import { toast } from "@/hooks/use-toast";
import { api, type SavedSip } from "@/lib/api";
import { formatAxisINR, formatPercent, formatShortINR, formatWholeINR } from "@/lib/format";
import { chanceOf, chanceWith, monthlyFor, PATHS, simulatePlan } from "@/lib/plan";
import { SIP_LIMITS, smoothValue } from "@/lib/sip";

const STYLES = [
  { value: "steady", label: "Steady", mean: 7.5, volatility: 5 },
  { value: "balanced", label: "Balanced", mean: 10, volatility: 11 },
  { value: "shares", label: "All shares", mean: 12, volatility: 18 },
] as const;

const INITIAL = { start: 0, monthly: 10_000, stepUp: 5, years: 15, mean: 12, volatility: 18, fee: 1, inflation: 0, goal: 5_000_000 };

function Money({ label, value, max, onChange, hint }: { label: string; value: number; max: number; onChange: (v: number) => void; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <span className="relative block">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft">₹</span>
        <input inputMode="numeric" value={value ? value.toLocaleString("en-IN") : ""} placeholder="0" onChange={(e) => onChange(Math.min(Number(e.target.value.replace(/\D/g, "")), max))} className="field pl-8 tabular-nums" />
      </span>
      {hint && <span className="mt-1 block text-sm text-soft">{hint}</span>}
    </label>
  );
}

export default function SipPage() {
  const [p, setP] = useState(INITIAL);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const { data: saved = [], reload } = useApi("sip", api.sip.list);
  const set = (change: Partial<typeof INITIAL>) => setP((old) => ({ ...old, ...change }));

  const plan = useMemo(
    () => ({ start: p.start, monthly: p.monthly, stepUp: p.stepUp / 100, years: p.years, meanReturn: p.mean / 100, volatility: p.volatility / 100, fee: p.fee / 100, inflation: p.inflation / 100 }),
    [p]
  );
  const out = useMemo(() => simulatePlan(plan), [plan]);
  const last = out.years.length - 1;
  const chance = chanceOf(out, p.goal);
  const free = useMemo(() => simulatePlan({ ...plan, fee: 0 }).p50.at(-1)!, [plan]);
  const paid = out.paid[last];
  const style = STYLES.find((s) => s.mean === p.mean && s.volatility === p.volatility)?.value;

  // How the middle result changes with the two things a saver can and can't control.
  const grid = useMemo(() => {
    const amounts = [0.5, 1, 1.5, 2].map((k) => Math.max(Math.round((p.monthly * k) / 500) * 500, 500));
    const spans = [Math.max(p.years - 5, 1), p.years, p.years + 5, p.years + 10].filter((y, i, all) => y <= 45 && all.indexOf(y) === i);
    const chancesFor = (years: number, all: number[]) => {
      const futures = simulatePlan({ ...plan, years });
      return all.map((monthly) => chanceWith(futures, p.start, monthly, p.goal));
    };
    return { amounts, rows: spans.map((years) => ({ years, chances: chancesFor(years, amounts) })) };
  }, [plan, p.start, p.monthly, p.years, p.goal]);

  const save = async () => {
    setSaving(true);
    try {
      await api.sip.simulate(name.trim(), p.monthly, p.years * 12, p.mean);
      toast({ variant: "success", title: `Saved “${name.trim()}”` });
      setName("");
      reload();
    } catch (cause) {
      toast({ variant: "error", title: "The plan was not saved", description: cause instanceof Error ? cause.message : undefined });
    } finally {
      setSaving(false);
    }
  };
  const open = (s: SavedSip) => {
    set({ monthly: s.sipAmount, years: Math.max(Math.round(s.durationMonths / 12), 1), mean: s.expectedReturn });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <PageHead title="SIP planner">Most calculators draw one smooth line. Markets don&apos;t, so this runs your plan through {PATHS.toLocaleString("en-IN")} possible futures and shows the spread.</PageHead>

      <div className="grid gap-x-14 gap-y-10 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-6">
          <Money label="Each month" value={p.monthly} max={SIP_LIMITS.maxAmount} onChange={(monthly) => set({ monthly })} />
          <Money label="Already saved" value={p.start} max={1e9} onChange={(start) => set({ start })} />
          <Slider label="For" value={p.years} min={1} max={40} step={1} onChange={(years) => set({ years })} format={(v) => `${v} ${v === 1 ? "year" : "years"}`} />
          <Slider label="Raise the amount each year by" value={p.stepUp} min={0} max={20} step={1} onChange={(stepUp) => set({ stepUp })} format={(v) => `${v}%`} />
          <div className="border-t border-line pt-5">
            <div className="label">Kind of fund</div>
            <Choice label="Kind of fund" value={style ?? ("" as never)} options={STYLES.map(({ value, label }) => ({ value, label }))} onChange={(v) => { const s = STYLES.find((x) => x.value === v)!; set({ mean: s.mean, volatility: s.volatility }); }} />
          </div>
          <Slider label="Average return a year" value={p.mean} min={0} max={20} step={0.5} onChange={(mean) => set({ mean })} format={(v) => `${v}%`} />
          <Slider label="Volatility" value={p.volatility} min={0} max={35} step={1} onChange={(volatility) => set({ volatility })} format={(v) => `${v}%`} />
          <Slider label="Fund fee a year" value={p.fee} min={0} max={2.5} step={0.05} onChange={(fee) => set({ fee })} format={(v) => `${v.toFixed(2)}%`} />
          <Slider label="Take off inflation of" value={p.inflation} min={0} max={10} step={0.5} onChange={(inflation) => set({ inflation })} format={(v) => (v ? `${v}%` : "Not counted")} hint={p.inflation ? "Results are in today's rupees." : undefined} />
          <p className="text-sm leading-relaxed text-soft">The returns are assumptions for you to test, not forecasts.</p>
        </div>

        <div className="min-w-0 space-y-12">
          <div>
            <div className="text-[15px] text-soft">Half of the futures end above</div>
            <div className="mt-1.5 text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-none tracking-[-0.055em]">{formatShortINR(out.p50[last])}</div>
            <p className="mt-3 text-soft">8 in 10 end between <span className="font-medium text-ink">{formatShortINR(out.p10[last])}</span> and <span className="font-medium text-ink">{formatShortINR(out.p90[last])}</span>.</p>
            <div className="mt-8">
              <LineChart
                x={out.years}
                bands={[
                  { name: "8 in 10 futures", color: "rgb(var(--c1))", low: out.p10, high: out.p90, opacity: 0.12 },
                  { name: "Middle half", color: "rgb(var(--c1))", low: out.p25, high: out.p75, opacity: 0.2 },
                ]}
                series={[
                  { name: "Middle result", color: "rgb(var(--c1))", values: out.p50, width: 2.5 },
                  { name: "Paid in", color: "rgb(var(--c2))", values: out.paid, width: 2 },
                ]}
                include={[0]}
                height={380}
                formatX={(y) => (y === 0 ? "Now" : `${Math.round(y)}y`)}
                formatXFull={(y) => (y === 0 ? "Now" : `After ${y} ${y === 1 ? "year" : "years"}`)}
                formatY={formatShortINR}
                formatTick={formatAxisINR}
                label={`Range of values for the plan over ${p.years} years`}
              />
            </div>
          </div>
          <Figures items={[
            { label: "You pay in", value: formatShortINR(paid) },
            { label: "Middle growth", value: formatShortINR(out.p50[last] - paid) },
            { label: "Fees cost you", value: formatShortINR(Math.max(free - out.p50[last], 0)), note: "Against the same fund with no fee" },
            { label: "Smooth-line answer", value: formatShortINR(smoothValue({ start: p.start, monthly: p.monthly, months: p.years * 12, annualReturn: p.mean, inflation: p.inflation })), note: "Level payments, no fee, no ups and downs" },
          ]} />
        </div>
      </div>

      <Section title="Will it reach a goal?" note="Name an amount and see how many of the futures get there.">
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <Money label="Goal" value={p.goal} max={1e10} onChange={(goal) => set({ goal })} hint={p.goal ? formatShortINR(p.goal) : undefined} />
            <div className="mt-7 text-[3.4rem] font-semibold leading-none tracking-[-0.055em]">{Math.round(chance * 100)} in 100</div>
            <p className="mt-3 leading-relaxed text-soft">
              futures reach it. For 80 in 100, you would need <span className="font-medium text-ink">{formatWholeINR(Math.ceil(monthlyFor(out, p.start, p.goal, 0.8) / 100) * 100)} a month</span>. For an even chance, {formatWholeINR(Math.ceil(monthlyFor(out, p.start, p.goal, 0.5) / 100) * 100)}.
            </p>
          </div>
          <div className="min-w-0">
            <h3 className="mb-3 text-[15px] font-medium">Chance of reaching it if you paid more, or waited longer</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-0.5 text-center tabular-nums">
                <thead><tr className="text-sm text-soft"><th className="text-left font-medium">Years</th>{grid.amounts.map((a, i) => <th key={i} className="pb-1.5 font-medium">{formatWholeINR(a)}</th>)}</tr></thead>
                <tbody>{grid.rows.map((row) => (
                  <tr key={row.years}>
                    <th scope="row" className="text-left text-sm font-medium text-soft">{row.years}</th>
                    {row.chances.map((c, i) => <td key={i} className="h-12 min-w-[64px]" style={{ background: `rgb(var(--c1) / ${0.05 + c * 0.85})`, color: c > 0.55 ? "rgb(var(--ground))" : undefined, outline: row.years === p.years && i === 1 ? "2px solid rgb(var(--ink))" : undefined, outlineOffset: -2 }}>{Math.round(c * 100)}%</td>)}
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <p className="mt-3 text-sm text-soft">The outlined cell is your plan. Time usually helps more than money, because the money you add early has longest to grow.</p>
          </div>
        </div>
      </Section>

      <Section title="Saved plans" action={
        <form className="flex w-full gap-2 sm:w-auto" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="Name this plan" aria-label="Name this plan" className="field sm:w-64" />
          <button className="btn-primary" disabled={saving || !name.trim() || !p.monthly}>Save</button>
        </form>
      }>
        {saved.length ? (
          <ul>{saved.map((s) => (
            <li key={s.id}><button onClick={() => open(s)} className="flex w-full flex-wrap items-baseline justify-between gap-x-6 border-b border-line py-3.5 text-left hover:bg-inset">
              <span className="font-medium">{s.fundName}</span>
              <span className="text-[15px] tabular-nums text-soft">{formatWholeINR(s.sipAmount)} a month, {+(s.durationMonths / 12).toFixed(1)} years at {formatPercent(s.expectedReturn / 100)}</span>
            </button></li>
          ))}</ul>
        ) : <p className="text-soft">Name a plan to keep its monthly amount, years and average return.</p>}
      </Section>
    </>
  );
}
