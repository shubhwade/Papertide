"use client";

import { useState } from "react";
import { Choice, Figures, Section, Slider } from "@/components/app/parts";
import { LineChart } from "@/components/charts/line-chart";
import { formatChange, formatPercent, formatShortINR, formatWholeINR } from "@/lib/format";
import { Answer, Bench, NumberField } from "./frame";

const CONTRACTS = [{ value: 65, label: "Nifty 50" }, { value: 30, label: "Bank Nifty" }];
const MOVES = Array.from({ length: 81 }, (_, i) => -20 + i * 0.5);

export function FuturesLab() {
  const [lot, setLot] = useState(65);
  const [level, setLevel] = useState(25_000);
  const [lots, setLots] = useState(1);
  const [margin, setMargin] = useState(15);
  const [cash, setCash] = useState(300_000);
  const [move, setMove] = useState(-3);
  const value = level * lot * lots;
  const needed = (value * margin) / 100;
  const leverage = cash > 0 ? value / cash : 0;
  const result = (value * move) / 100;
  const spare = cash - needed;
  const call = value > 0 ? (spare / value) * 100 : 0;
  const gone = value > 0 ? (cash / value) * 100 : 0;
  const allowed = cash >= needed && cash > 0;
  return (
    <Bench controls={<>
      <Choice label="Contract" value={lot} options={CONTRACTS} onChange={(v) => { setLot(v); setLevel(v === 65 ? 25_000 : 55_000); }} />
      <NumberField label="Index level" value={level} onChange={setLevel} max={200_000} />
      <Slider label={`Lots of ${lot}`} value={lots} min={1} max={10} step={1} onChange={setLots} format={(v) => `${v}`} />
      <NumberField label="Your money" value={cash} onChange={setCash} prefix="₹" max={1e8} />
      <Slider label="Margin the broker asks" value={margin} min={8} max={50} step={1} onChange={setMargin} format={(v) => `${v}%`} />
      <Slider label="The index moves" value={move} min={-20} max={20} step={0.5} onChange={setMove} format={(v) => formatChange(v / 100)} />
    </>}>
      <Answer label="You control" value={formatShortINR(value)}>
        {allowed ? <>with {formatShortINR(cash)}, so every move is multiplied by <strong>{leverage.toFixed(1)}</strong>. A {formatChange(move / 100)} move {result < 0 ? "loses" : "makes"} <strong>{formatWholeINR(Math.abs(result))}</strong>, which is {formatPercent(Math.abs(result) / cash, 0)} of your money.{result < -cash && <strong> You would owe the broker {formatWholeINR(-result - cash)} on top.</strong>}</> : <>The broker needs {formatWholeINR(needed)} to open this, more than you have. Use fewer lots.</>}
      </Answer>
      {allowed && <>
        <Figures items={[
          { label: "Margin needed", value: formatShortINR(needed), note: `${formatShortINR(spare)} left over` },
          { label: "Margin call at", value: formatChange(-call / 100), note: "The broker asks for more money" },
          { label: "Wiped out at", value: formatChange(-gone / 100), note: "Your money is gone" },
        ]} />
        <Section title="What happens to your money" note="The index line is what you would have made by owning the same money's worth of it, with no borrowing.">
          <LineChart x={MOVES} series={[{ name: "With futures", color: "rgb(var(--c1))", values: MOVES.map((m) => cash + (value * m) / 100), width: 2.5 }, { name: "Without leverage", color: "rgb(var(--c2))", values: MOVES.map((m) => cash * (1 + m / 100)), width: 2 }]}
            references={[{ value: 0, label: "Nothing left" }]} include={[0]} markers={[{ at: move, value: cash + result, color: "rgb(var(--ink))", label: "Your move" }]} height={340}
            formatX={(v) => formatChange(v / 100, 0)} formatXFull={(v) => `Index ${formatChange(v / 100)}`} formatY={(v) => (v < 0 ? "−" : "") + formatWholeINR(Math.abs(v))} label="Your money after moves of up to 20% either way" />
          <p className="mt-4 max-w-3xl leading-relaxed text-soft">Gains and losses are settled in cash every day. You can be right about the month and still be closed out by one bad week. In March 2020 the Nifty fell 13% in a single day.</p>
        </Section>
      </>}
    </Bench>
  );
}
