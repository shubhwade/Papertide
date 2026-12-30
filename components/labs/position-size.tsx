"use client";

import { useMemo, useState } from "react";
import { Figures, Section, Slider } from "@/components/app/parts";
import { LineChart } from "@/components/charts/line-chart";
import { positionSize } from "@/lib/analytics";
import { formatINR, formatPercent, formatWholeINR } from "@/lib/format";
import { expectancy, tradeRuns } from "@/lib/labs";
import { Answer, Bench, Grid, NumberField } from "./frame";

const RISKS = [1, 2, 5, 10, 20];
const TRADES = 100;

export function PositionSizeLab() {
  const [account, setAccount] = useState(100_000);
  const [price, setPrice] = useState(750);
  const [stop, setStop] = useState(8);
  const [risk, setRisk] = useState(2);
  const [winRate, setWinRate] = useState(45);
  const [reward, setReward] = useState(1.5);
  const at = price * (1 - stop / 100);
  const shares = positionSize(account, account, price, at, risk / 100);
  const edge = expectancy(winRate / 100, reward);
  const runs = useMemo(() => tradeRuns({ winRate: winRate / 100, reward, risk: risk / 100, trades: TRADES }), [winRate, reward, risk]);
  const danger = useMemo(() => [35, 45, 55].map((w) => ({ name: `${w}% wins`, values: RISKS.map((r) => tradeRuns({ winRate: w / 100, reward, risk: r / 100, trades: TRADES, runs: 200 }).halved) })), [reward]);
  return (
    <Bench controls={<>
      <NumberField label="Account" value={account} onChange={setAccount} prefix="₹" />
      <NumberField label="Share price" value={price} onChange={setPrice} prefix="₹" max={1e6} />
      <Slider label="You would sell if it fell" value={stop} min={1} max={30} step={1} onChange={setStop} format={(v) => `${v}%`} />
      <Slider label="Most to lose on this trade" value={risk} min={0.5} max={20} step={0.5} onChange={setRisk} format={(v) => `${v}%`} hint="Share of the whole account." />
      <div className="border-t border-line pt-5"><Slider label="Trades that win" value={winRate} min={10} max={90} step={1} onChange={setWinRate} format={(v) => `${v}%`} /></div>
      <Slider label="A win pays" value={reward} min={0.5} max={5} step={0.1} onChange={setReward} format={(v) => `${v.toFixed(1)} times the risk`} />
    </>}>
      <Answer label="Buy" value={`${shares.toLocaleString("en-IN")} ${shares === 1 ? "share" : "shares"}`}>
        You accept losing {formatWholeINR((account * risk) / 100)}. Each share loses {formatINR(price - at)} if you sell at {formatINR(at)}, so {formatWholeINR((account * risk) / 100)} ÷ {formatINR(price - at)} gives the size. That is <strong>{formatPercent(account ? (shares * price) / account : 0, 0)} of the account</strong>{shares * price > account * 0.98 && ", capped by the cash you have"}.
      </Answer>
      <Figures items={[
        { label: "Average trade", value: `${edge >= 0 ? "+" : "−"}${Math.abs(edge).toFixed(2)} × risk`, tone: edge >= 0 ? "gain" : "loss", note: edge > 0 ? "The rules make money over time" : "The rules lose money over time" },
        { label: "Win rate to break even", value: formatPercent(1 / (1 + reward), 0), note: `When wins pay ${reward.toFixed(1)} times the risk` },
        { label: "Chance of halving", value: formatPercent(runs.halved, 0), note: `Over ${TRADES} trades` },
      ]} />
      <Section title={`The same rules, ${TRADES} trades, 400 different lives`} note="The rules never change here. Only luck does.">
        <LineChart x={runs.middle.map((_, i) => i)} bands={[{ name: "8 in 10 lives", color: "rgb(var(--c1))", low: runs.low.map((v) => v * account), high: runs.high.map((v) => v * account), opacity: 0.16 }]} series={[{ name: "Middle life", color: "rgb(var(--c1))", values: runs.middle.map((v) => v * account), width: 2.5 }]} references={[{ value: account, label: "Where you started" }]} include={[0]} height={340} formatX={(v) => `${v}`} formatXFull={(v) => `After ${v} trades`} formatY={formatWholeINR} label="Range of account values over 100 trades" />
      </Section>
      <Section title="How much is too much?" note={`Chance that the account halves from a high point within ${TRADES} trades, when wins pay ${reward.toFixed(1)} times the risk.`}>
        <Grid corner="Risk per trade" columns={RISKS.map((r) => `${r}%`)} rows={danger} format={(v) => formatPercent(v, 0)} shade={(v) => v} />
        <p className="mt-4 max-w-3xl leading-relaxed text-soft">Even winning rules go broke when each trade is too big. This is why the usual advice is to risk 1% to 2%.</p>
      </Section>
    </Bench>
  );
}
