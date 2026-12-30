"use client";

import { useState } from "react";
import { Figures, Section, Slider } from "@/components/app/parts";
import { LineChart } from "@/components/charts/line-chart";
import { formatINR, formatWholeINR } from "@/lib/format";
import { optionValue, positionProfit, type Leg } from "@/lib/labs";
import { cn } from "@/lib/utils";
import { Answer, Bench } from "./frame";

const SPOT = 1000;

type Shape = { id: string; name: string; view: string; legs: (strike: number) => Leg[] };
const SHAPES: Shape[] = [
  { id: "call", name: "Buy a call", view: "You think it will rise, soon and by a lot.", legs: (k) => [{ kind: "call", side: 1, strike: k }] },
  { id: "put", name: "Buy a put", view: "You think it will fall, soon and by a lot.", legs: (k) => [{ kind: "put", side: 1, strike: k }] },
  { id: "sell", name: "Sell a call", view: "You think it will not rise. You are paid now, and carry a loss with no upper limit.", legs: (k) => [{ kind: "call", side: -1, strike: k }] },
  { id: "covered", name: "Covered call", view: "You own the share and give up some of the rise for cash today.", legs: (k) => [{ kind: "share", side: 1, strike: 0 }, { kind: "call", side: -1, strike: k }] },
  { id: "protective", name: "Protective put", view: "You own the share and buy insurance against a fall.", legs: (k) => [{ kind: "share", side: 1, strike: 0 }, { kind: "put", side: 1, strike: k }] },
  { id: "spread", name: "Bull call spread", view: "You think it will rise a little, and want to pay less.", legs: (k) => [{ kind: "call", side: 1, strike: k }, { kind: "call", side: -1, strike: k * 1.1 }] },
  { id: "straddle", name: "Straddle", view: "You expect a big move but don't know which way.", legs: (k) => [{ kind: "call", side: 1, strike: k }, { kind: "put", side: 1, strike: k }] },
];

const X = Array.from({ length: 161 }, (_, i) => 600 + i * 5);
const signed = (v: number) => `${v < 0 ? "−" : "+"}${formatINR(Math.abs(v))}`;

export function OptionsLab() {
  const [id, setId] = useState("call");
  const [strike, setStrike] = useState(1000);
  const [days, setDays] = useState(30);
  const [volatility, setVolatility] = useState(25);
  const [passed, setPassed] = useState(0);
  const shape = SHAPES.find((s) => s.id === id)!;
  const legs = shape.legs(strike);
  const open = { spot: SPOT, days, volatility: volatility / 100, rate: 0.065 };
  const left = Math.max(days - passed, 0);
  const atEnd = X.map((x) => positionProfit(legs, x, 0, open));
  const today = X.map((x) => positionProfit(legs, x, left, open));
  const greeks = legs.reduce(
    (sum, leg) => {
      if (leg.kind === "share") return { ...sum, delta: sum.delta + leg.side };
      const v = optionValue({ kind: leg.kind, strike: leg.strike, ...open, days: left });
      return { price: sum.price + leg.side * v.price, delta: sum.delta + leg.side * v.delta, theta: sum.theta + leg.side * v.theta, vega: sum.vega + leg.side * v.vega };
    },
    { price: 0, delta: 0, theta: 0, vega: 0 }
  );
  const premium = legs.reduce((sum, leg) => (leg.kind === "share" ? sum : sum + leg.side * optionValue({ kind: leg.kind, strike: leg.strike, ...open }).price), 0);
  const breaks = X.flatMap((x, i) => (i && Math.sign(atEnd[i]) !== Math.sign(atEnd[i - 1]) ? [X[i - 1] + (5 * -atEnd[i - 1]) / (atEnd[i] - atEnd[i - 1])] : []));
  // Widely spaced prices reveal whether a loss or gain keeps growing.
  const far = [0.01, 20_000].map((x) => positionProfit(legs, x, 0, open));
  const every = [...far, ...atEnd];
  const openUp = far[1] > Math.max(...atEnd) + 1;
  const openDown = far[1] < Math.min(...atEnd) - 1;

  return (
    <Bench controls={<>
      <div>
        <div className="label">Position</div>
        <div className="border-t border-line">{SHAPES.map((s) => (
          <button key={s.id} aria-pressed={s.id === id} onClick={() => setId(s.id)} className={cn("flex w-full items-center justify-between border-b border-line py-2.5 text-left text-[15px]", s.id === id ? "font-medium" : "text-soft hover:text-ink")}>{s.name}{s.id === id && <span className="h-2 w-2 rounded-full bg-c2" />}</button>
        ))}</div>
      </div>
      <Slider label="Strike price" value={strike} min={800} max={1200} step={10} onChange={setStrike} format={formatWholeINR} hint={`The share costs ${formatWholeINR(SPOT)} today.`} />
      <Slider label="Days to expiry" value={days} min={1} max={90} step={1} onChange={(v) => { setDays(v); setPassed(Math.min(passed, v)); }} format={(v) => `${v}`} />
      <Slider label="Volatility" value={volatility} min={5} max={80} step={1} onChange={setVolatility} format={(v) => `${v}%`} />
      <Slider label="Let time pass" value={passed} min={0} max={days} step={1} onChange={setPassed} format={(v) => (v ? `${v} days later` : "Today")} />
    </>}>
      <Answer label={premium >= 0 ? "You pay" : "You are paid"} value={`${formatINR(Math.abs(premium))} a share`}>
        {shape.view}{" "}
        {breaks.length > 0 && <>At expiry you come out even at <strong>{breaks.map((b) => formatWholeINR(b)).join(" and ")}</strong>.</>}
      </Answer>
      <LineChart
        x={X}
        series={[{ name: "At expiry", color: "rgb(var(--c1))", values: atEnd, width: 2.5 }, { name: left ? `With ${left} days left` : "Now", color: "rgb(var(--c2))", values: today, width: 2 }]}
        references={[{ value: 0, label: "Break even" }]} markers={[{ at: SPOT, value: positionProfit(legs, SPOT, left, open), color: "rgb(var(--ink))", label: "Price today" }]}
        height={360} formatX={(v) => formatWholeINR(v)} formatXFull={(v) => `Share at ${formatWholeINR(v)}`} formatY={signed} formatTick={(v) => `${v < 0 ? "−" : ""}₹${Math.abs(Math.round(v))}`}
        label={`${shape.name}: profit or loss per share for share prices from ₹600 to ₹1,400`}
      />
      <Figures items={[
        { label: "Most you can lose", value: openDown ? "No limit" : formatINR(Math.abs(Math.min(...every, 0))) },
        { label: "Most you can gain", value: openUp ? "No limit" : formatINR(Math.max(...every, 0)) },
      ]} />
      <Section title="What moves the price" note={`For this position with ${left} days left and the share at ${formatWholeINR(SPOT)}.`}>
        <dl className="grid gap-x-12 sm:grid-cols-3">
          {[
            { name: "Delta", value: greeks.delta.toFixed(2), text: "Rupees gained when the share rises ₹1." },
            { name: "Theta", value: signed(greeks.theta), text: "What one more day does, if nothing else changes." },
            { name: "Vega", value: signed(greeks.vega), text: "What 1 point more volatility does." },
          ].map((g) => <div key={g.name} className="border-t border-line py-4"><dt className="text-soft">{g.name}</dt><dd className="mt-1 text-[1.6rem] font-medium tracking-[-0.03em] tabular-nums">{g.value.replace("-", "−")}</dd><dd className="mt-1 text-[15px] text-soft">{g.text}</dd></div>)}
        </dl>
        <p className="mt-4 max-w-3xl leading-relaxed text-soft">Slide the days forward with the share where it is. A bought option melts, fastest near the end. That is why buyers can be right about the direction and still lose.</p>
        <p className="mt-3 text-sm text-soft">Black-Scholes values for a European option on a share that pays no dividend, with interest at 6.5%.</p>
      </Section>
    </Bench>
  );
}
