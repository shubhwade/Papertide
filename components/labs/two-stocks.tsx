"use client";

import { useMemo, useState } from "react";
import { Figures, Section, Slider } from "@/components/app/parts";
import { useWidth } from "@/hooks/use-width";
import { annualVolatility, correlation, returnsOf } from "@/lib/analytics";
import { ticksFor } from "@/lib/curve";
import { formatPercent } from "@/lib/format";
import { twoStockMixes, type Mix } from "@/lib/labs";
import { getHistory, STOCKS } from "@/lib/market";
import { Answer, Bench } from "./frame";

const EVEN = 0.12;

export function TwoStocksLab() {
  const [a, setA] = useState("TATASTEEL");
  const [b, setB] = useState("HINDUNILVR");
  const [weight, setWeight] = useState(50);
  const [together, setTogether] = useState<number | null>(null);
  const facts = useMemo(() => {
    const read = (s: string) => returnsOf(getHistory(s, 731).map((h) => h.price));
    const [x, y] = [read(a), read(b)];
    return { a: annualVolatility(x), b: annualVolatility(y), link: a === b ? 1 : correlation(x, y) };
  }, [a, b]);
  const link = together ?? facts.link;
  // The past return of one stock says little about its future, so riskier stocks are simply assumed to earn more.
  const [ra, rb] = [EVEN + (facts.a - 0.25) * 0.4, EVEN + (facts.b - 0.25) * 0.4];
  const { mixes, calmest, mixOf } = twoStockMixes({ risk: facts.a, reward: ra }, { risk: facts.b, reward: rb }, link);
  const here = mixOf(weight / 100);
  const average = (weight / 100) * facts.a + (1 - weight / 100) * facts.b;
  const pick = (value: string, set: (v: string) => void, label: string) => (
    <label className="block"><span className="label">{label}</span>
      <select className="field" value={value} onChange={(e) => { set(e.target.value); setTogether(null); }}>{STOCKS.map((s) => <option key={s.symbol} value={s.symbol}>{s.name}</option>)}</select>
    </label>
  );
  return (
    <Bench controls={<>
      {pick(a, setA, "First stock")}{pick(b, setB, "Second stock")}
      <Slider label={`Money in ${a}`} value={weight} min={0} max={100} step={1} onChange={setWeight} format={(v) => `${v}%`} />
      <Slider label="Correlation" value={+link.toFixed(2)} min={-1} max={1} step={0.05} onChange={setTogether} format={(v) => v.toFixed(2).replace("-", "−")} hint={together === null ? "Measured from two simulated years." : `Your own setting. Measured: ${facts.link.toFixed(2)}.`} />
      {together !== null && <button className="link text-[15px]" onClick={() => setTogether(null)}>Use the measured one</button>}
    </>}>
      <Answer label="Volatility of the pair" value={formatPercent(here.risk)}>
        Averaging the two would give {formatPercent(average)}. Because they don&apos;t move in step, the pair swings <strong>{formatPercent(Math.max(1 - here.risk / average, 0), 0)} less</strong>. The calmest mix is <strong>{formatPercent(calmest.weight, 0)} {a}</strong>, at {formatPercent(calmest.risk)}.
      </Answer>
      <Figures items={[{ label: `${a} alone`, value: formatPercent(facts.a) }, { label: `${b} alone`, value: formatPercent(facts.b) }, { label: "Correlation", value: link.toFixed(2).replace("-", "−") }, { label: "Calmest mix", value: formatPercent(calmest.risk) }]} />
      <Section title="Every mix of the two" note="Move left for a calmer ride, up for more return. Below the leftmost point, you take more risk for less return, so no one should stay there. Drag the correlation to −1 and to 1 to see the curve open and close.">
        <Frontier mixes={mixes} here={here} calmest={calmest} names={[a, b]} />
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-soft">Expected returns here are an assumption: 12% for a stock with 25% volatility, and more for a riskier one. Volatility and correlation are measured from Papertide&apos;s simulated prices.</p>
      </Section>
    </Bench>
  );
}

function Frontier({ mixes, here, calmest, names }: { mixes: Mix[]; here: Mix; calmest: Mix; names: [string, string] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const height = 380;
  const [x0, x1] = [0, Math.max(...mixes.map((m) => m.risk)) * 1.15];
  const rewards = mixes.map((m) => m.reward);
  const room = Math.max((Math.max(...rewards) - Math.min(...rewards)) * 0.25, 0.01);
  const [y0, y1] = [Math.min(...rewards) - room, Math.max(...rewards) + room];
  const px = (v: number) => 48 + ((v - x0) / (x1 - x0)) * (width - 60);
  const py = (v: number) => 14 + (1 - (v - y0) / (y1 - y0)) * (height - 60);
  const ends = [mixes[mixes.length - 1], mixes[0]];
  return (
    <div ref={ref} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Expected return against volatility for every mix of the two stocks" className="overflow-visible">
          {ticksFor(y0, y1, 5).map((t) => <g key={t}><line x1={48} x2={width} y1={py(t)} y2={py(t)} stroke="rgb(var(--line))" /><text x={40} y={py(t) + 4} textAnchor="end" className="fill-soft text-[12px]">{formatPercent(t, 0)}</text></g>)}
          {ticksFor(x0, x1, 6).map((t) => <text key={t} x={px(t)} y={height - 26} textAnchor="middle" className="fill-soft text-[12px]">{formatPercent(t, 0)}</text>)}
          <text x={width} y={height - 6} textAnchor="end" className="fill-ink text-[12.5px] font-medium">Volatility</text>
          <text x={54} y={12} className="fill-ink text-[12.5px] font-medium">Expected return</text>
          <path d={mixes.map((m, i) => `${i ? "L" : "M"}${px(m.risk)} ${py(m.reward)}`).join("")} fill="none" stroke="rgb(var(--c1))" strokeWidth="2.5" />
          <line x1={px(ends[0].risk)} y1={py(ends[0].reward)} x2={px(ends[1].risk)} y2={py(ends[1].reward)} stroke="rgb(var(--soft))" strokeDasharray="3 5" />
          {ends.map((m, i) => <g key={i}><circle cx={px(m.risk)} cy={py(m.reward)} r="4.5" fill="rgb(var(--ink))" /><text x={px(m.risk)} y={py(m.reward) + (m.reward >= ends[1 - i].reward ? -12 : 20)} textAnchor="middle" className="fill-ink text-[12.5px] font-medium">{names[i]}</text></g>)}
          <circle cx={px(calmest.risk)} cy={py(calmest.reward)} r="5" fill="rgb(var(--ground))" stroke="rgb(var(--c1))" strokeWidth="2" />
          <text x={px(calmest.risk) - 11} y={py(calmest.reward) + 4} textAnchor="end" className="fill-soft text-[12.5px]">Calmest</text>
          <circle cx={px(here.risk)} cy={py(here.reward)} r="7.5" fill="rgb(var(--c2))" stroke="rgb(var(--ground))" strokeWidth="2.5" />
          <text x={px(here.risk) - 14} y={py(here.reward) - 10} textAnchor="end" className="fill-ink text-[12.5px] font-semibold">Your mix</text>
        </svg>
      )}
    </div>
  );
}
