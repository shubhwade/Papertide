"use client";

import { useMemo, useState } from "react";
import { Figures, Section, Slider } from "@/components/app/parts";
import { LineChart } from "@/components/charts/line-chart";
import { maxDrawdown, movingAverage, rsi } from "@/lib/analytics";
import { deliveryCharges } from "@/lib/costs";
import { formatChange, formatDate, formatINR, formatMonth, formatPercent, formatWholeINR } from "@/lib/format";
import { crossoverTest } from "@/lib/labs";
import { getHistory, STOCKS } from "@/lib/market";
import { Answer, Bench } from "./frame";

const ALL = STOCKS.map((s) => s.symbol as string);
const START = 10_000;
/** One side of a ₹1 lakh delivery order, averaged over buying and selling. */
const COST = (deliveryCharges(100_000, "BUY").total + deliveryCharges(100_000, "SELL").total) / 200_000;

function test(symbol: string, short: number, long: number) {
  const history = getHistory(symbol, 5000);
  const prices = history.map((h) => h.price);
  const averages = [movingAverage(prices, short), movingAverage(prices, long)] as const;
  return { history, prices, averages, result: crossoverTest(prices, averages[0], averages[1], COST) };
}

export function IndicatorsLab() {
  const [symbol, setSymbol] = useState("TATAMOTORS");
  const [short, setShort] = useState(20);
  const [long, setLong] = useState(100);
  const { history, prices, averages, result } = useMemo(() => test(symbol, short, long), [symbol, short, long]);
  const everywhere = useMemo(() => ALL.map((s) => ({ symbol: s, result: test(s, short, long).result! })).filter((r) => r.result), [short, long]);
  const strength = useMemo(() => rsi(prices), [prices]);
  if (!result) return null;
  const x = history.map((h) => h.time);
  const wins = everywhere.filter((r) => r.result.rule > r.result.hold).length;
  const recent = -366;
  const fallRule = maxDrawdown(result.points.map((p) => p.rule)).depth;
  const fallHold = maxDrawdown(result.points.map((p) => p.hold)).depth;

  return (
    <Bench controls={<>
      <label className="block"><span className="label">Stock</span><select className="field" value={symbol} onChange={(e) => setSymbol(e.target.value)}>{STOCKS.map((s) => <option key={s.symbol} value={s.symbol}>{s.name}</option>)}</select></label>
      <Slider label="Short average" value={short} min={5} max={60} step={1} onChange={(v) => { setShort(v); if (v >= long) setLong(v + 10); }} format={(v) => `${v} days`} />
      <Slider label="Long average" value={long} min={20} max={250} step={5} onChange={(v) => { setLong(v); if (v <= short) setShort(Math.max(v - 10, 5)); }} format={(v) => `${v} days`} />
      <p className="text-[15px] leading-relaxed text-soft">The rule: hold the stock while its short average is above its long one, and hold cash otherwise. Yesterday&apos;s averages decide today, and every trade pays {formatPercent(COST, 2)} in charges.</p>
    </>}>
      <Answer label={`${formatWholeINR(START)} following the rule became`} value={formatWholeINR(START * (1 + result.rule))}>
        Simply holding {symbol} made it <strong>{formatWholeINR(START * (1 + result.hold))}</strong>. The rule traded {result.trades} times and held the stock {formatPercent(result.invested, 0)} of the days.
      </Answer>
      <LineChart
        x={result.points.map((p) => x[p.at])}
        series={[{ name: "Following the rule", color: "rgb(var(--c1))", values: result.points.map((p) => START * p.rule), width: 2.25 }, { name: "Just holding", color: "rgb(var(--c2))", values: result.points.map((p) => START * p.hold), width: 1.75 }]}
        height={320} formatX={formatMonth} formatXFull={formatDate} formatY={formatWholeINR} label="Growth of ₹10,000 following the rule and just holding"
      />
      <Figures items={[
        { label: "Rule", value: formatChange(result.rule), note: `Deepest fall ${formatPercent(-fallRule, 0)}` },
        { label: "Holding", value: formatChange(result.hold), note: `Deepest fall ${formatPercent(-fallHold, 0)}` },
        { label: "Rule won on", value: `${wins} of ${everywhere.length}`, note: "The same settings on every stock" },
      ]} />
      <p className="max-w-3xl leading-relaxed text-soft">Try to find settings that win here, then look at the last figure. Settings picked because they suited one stock&apos;s past rarely suit the others. That trap is called overfitting, and it is how most trading rules look good before they lose money.</p>
      <Section title="The averages, last 12 months" note="A crossing comes after the turn, never before it, because an average is made of old prices.">
        <LineChart
          x={x.slice(recent)}
          series={[{ name: "Price", color: "rgb(var(--soft))", values: prices.slice(recent), width: 1.25 }, { name: `${short}-day average`, color: "rgb(var(--c1))", values: averages[0].slice(recent), width: 2.25 }, { name: `${long}-day average`, color: "rgb(var(--c2))", values: averages[1].slice(recent), width: 2.25 }]}
          height={320} formatX={formatMonth} formatXFull={formatDate} formatY={formatINR} formatTick={formatWholeINR} label="Price with its short and long moving averages"
        />
      </Section>
      <Section title="Relative strength index, 14 days" note="Above 70 is called overbought and below 30 oversold. See how often the price kept going anyway.">
        <LineChart x={x.slice(recent)} series={[{ name: "RSI", color: "rgb(var(--c1))", values: strength.slice(recent), width: 1.75 }]} references={[{ value: 70, label: "70" }, { value: 30, label: "30" }]} include={[0, 100]} height={210} formatX={formatMonth} formatXFull={formatDate} formatY={(v) => v.toFixed(0)} label="Relative strength index over the last 12 months" />
      </Section>
    </Bench>
  );
}
