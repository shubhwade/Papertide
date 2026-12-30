"use client";

import { useMemo, useState } from "react";
import { Figures, Section, Slider } from "@/components/app/parts";
import { LineChart } from "@/components/charts/line-chart";
import { formatChange, formatINR, formatPercent, formatWholeINR } from "@/lib/format";
import { bondPrice } from "@/lib/labs";
import { Answer, Bench, Grid } from "./frame";

const RATES = Array.from({ length: 57 }, (_, i) => 1 + i * 0.25);

export function BondLab() {
  const [coupon, setCoupon] = useState(7);
  const [years, setYears] = useState(10);
  const [rate, setRate] = useState(7);
  const [shift, setShift] = useState(1);
  const bond = { face: 1000, coupon: coupon / 100, years, rate: rate / 100 };
  const now = bondPrice(bond);
  const after = bondPrice({ ...bond, rate: Math.max(rate + shift, 0) / 100 });
  const change = after.price / now.price - 1;
  const prices = useMemo(() => RATES.map((r) => bondPrice({ face: 1000, coupon: coupon / 100, years, rate: r / 100 }).price), [coupon, years]);
  const straight = RATES.map((r) => now.price * (1 - now.modified * (r - rate) / 100));
  const spans = [1, 3, 5, 10, 20, 30];
  const moves = [-2, -1, 1, 2];
  return (
    <Bench controls={<>
      <Slider label="Coupon" value={coupon} min={0} max={12} step={0.25} onChange={setCoupon} format={(v) => `${v}%`} hint="Interest it pays each year on ₹1,000." />
      <Slider label="Years to maturity" value={years} min={1} max={40} step={1} onChange={setYears} format={(v) => `${v}`} />
      <Slider label="Market rate now" value={rate} min={1} max={15} step={0.25} onChange={setRate} format={(v) => `${v}%`} hint="What new bonds of this kind pay." />
      <Slider label="Then rates move by" value={shift} min={-3} max={3} step={0.25} onChange={setShift} format={(v) => `${v > 0 ? "+" : ""}${v} ${Math.abs(v) === 1 ? "point" : "points"}`} />
    </>}>
      <Answer label="Price of a ₹1,000 bond" value={formatINR(now.price)}>
        {Math.abs(coupon - rate) < 0.01 ? "It pays what the market pays, so it sells at its face value." : coupon > rate ? <>It pays more than new bonds do, so buyers offer <strong>more than ₹1,000</strong>.</> : <>It pays less than new bonds do, so it only sells for <strong>less than ₹1,000</strong>.</>}{" "}
        If rates move {shift > 0 ? "up" : "down"} {Math.abs(shift)} {Math.abs(shift) === 1 ? "point" : "points"}, the price goes to {formatINR(after.price)}, a change of <strong>{formatChange(change)}</strong>.
      </Answer>
      <Figures items={[
        { label: "Duration", value: `${now.macaulay.toFixed(1)} years`, note: "Average wait for your money" },
        { label: "Rate sensitivity", value: `${now.modified.toFixed(2)}%`, note: "Lost for each 1 point rise, roughly" },
        { label: "Convexity", value: now.convexity.toFixed(0), note: "How much the line bends in your favour" },
      ]} />
      <Section title="Price against the market rate" note="The dashed line uses duration alone. The real price bends above it, so you lose a little less and gain a little more than duration says.">
        <LineChart
          x={RATES}
          series={[{ name: "Bond price", color: "rgb(var(--c1))", values: prices, width: 2.5 }, { name: "Duration's estimate", color: "rgb(var(--c2))", values: straight.map((v) => (v > 0 && v <= Math.max(...prices) ? v : null)), dashed: true, width: 2 }]}
          markers={[{ at: rate, value: now.price, color: "rgb(var(--ink))", label: "Now" }, { at: Math.min(Math.max(rate + shift, 1), 15), value: bondPrice({ ...bond, rate: Math.min(Math.max(rate + shift, 1), 15) / 100 }).price, color: "rgb(var(--c2))", label: "After the move" }]}
          height={340} formatX={(v) => `${v.toFixed(0)}%`} formatXFull={(v) => `Market rate ${v}%`} formatY={formatINR} formatTick={formatWholeINR}
          label="Bond price for market rates from 1% to 15%"
        />
      </Section>
      <Section title="Longer means shakier" note={`What the same ${coupon}% bond gains or loses for each move in rates, by years to maturity.`}>
        <Grid corner="Years" columns={moves.map((m) => `${m > 0 ? "+" : "−"}${Math.abs(m)} ${Math.abs(m) === 1 ? "point" : "points"}`)} rows={spans.map((y) => ({ name: `${y}`, values: moves.map((m) => bondPrice({ ...bond, years: y, rate: Math.max(rate + m, 0) / 100 }).price / bondPrice({ ...bond, years: y }).price - 1) }))} format={(v) => formatChange(v)} shade={(v) => Math.abs(v) / 0.4} />
        <p className="mt-4 text-soft">Hold to maturity and you still get ₹1,000 and every coupon, unless the borrower fails. The loss is real only if you sell early. A government bond is safe from default but still carries this risk: {formatPercent(Math.abs(bondPrice({ ...bond, years: 30, rate: (rate + 1) / 100 }).price / bondPrice({ ...bond, years: 30 }).price - 1), 0)} for one point at 30 years.</p>
      </Section>
    </Bench>
  );
}
