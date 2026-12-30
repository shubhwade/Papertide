"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Figures, Loading, PageHead, Problem, Section, Signed, Slider } from "@/components/app/parts";
import { Heatmap } from "@/components/charts/heatmap";
import { Bar } from "@/components/trade/bar";
import { useAccount } from "@/hooks/use-account";
import { useApi } from "@/hooks/use-api";
import { correlationMatrix, portfolioRisk, stressLoss, type PortfolioRisk } from "@/lib/analytics";
import { api } from "@/lib/api";
import { formatDate, formatINR, formatPercent, formatLoss, formatWholeINR } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Real falls of the Nifty 50 from its high to its low. */
const FALLS = [
  { name: "Nifty 50, 2008", move: -0.6 },
  { name: "Nifty 50, early 2020", move: -0.38 },
  { name: "An ordinary correction", move: -0.1 },
];

function download(name: string, rows: (string | number)[][]) {
  const text = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([`\uFEFF${text}`], { type: "text/csv" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export default function PortfolioPage() {
  const { account, risk, minute, error, reload } = useAccount();
  const { data: history } = useApi("history", api.history);
  const { data: trades } = useApi("trades", () => api.stocks.transactions(100));

  if (error && !account) return <Problem message={error} retry={reload} />;
  if (!account) return <Loading />;

  const closed = [...(history?.closed ?? [])].reverse();
  const banked = closed.reduce((sum, c) => sum + c.profit, 0);
  const open = account.currentValue - account.investedValue;

  return (
    <>
      <PageHead
        title="Portfolio"
        action={trades && trades.length > 0 && (
          <button
            className="btn-line"
            onClick={() => download("papertide-orders.csv", [["Date", "Order", "Stock", "Shares", "Price", "Total"], ...trades.map((t) => [new Date(t.timestamp).toISOString(), t.type, t.stockSymbol, t.quantity, t.price, (t.price * t.quantity).toFixed(2)])])}
          >
            Download orders
          </button>
        )}
      />
      <Figures
        items={[
          { label: "Account value", value: formatWholeINR(account.totalValue), note: `${formatWholeINR(account.availableCash)} of it is cash` },
          { label: "Gain on what you hold", value: <Signed value={open} format={formatWholeINR} />, note: `Paid ${formatWholeINR(account.investedValue)}` },
          { label: "Gain locked in by sales", value: <Signed value={banked} format={formatWholeINR} />, note: `${closed.length} ${closed.length === 1 ? "sale" : "sales"}` },
          { label: "Volatility", value: formatPercent(risk?.volatility ?? 0), note: "Usual size of a year's swing" },
        ]}
      />

      {!risk ? (
        <div className="border-y border-line py-12">
          <p className="max-w-xl text-[1.7rem] font-medium leading-[1.2] tracking-[-0.035em]">There is nothing to analyse until you own something.</p>
          <p className="mt-4 max-w-xl leading-relaxed text-soft">Buy shares in two or more companies, and this page will show which one carries your risk, how they move together, and what a crash would do.</p>
          <Link href="/dashboard/stocks" className="btn-primary mt-6">See the market</Link>
        </div>
      ) : (
        <>
          <Section title="Holdings">
            <div className="overflow-x-auto">
              <table className="table-plain">
                <thead><tr><th>Stock</th><th className="num">Shares</th><th className="num">Average price</th><th className="num">Price now</th><th className="num">Value</th><th className="num">Gain</th><th className="num">Gain %</th></tr></thead>
                <tbody>
                  {[...account.holdings].sort((a, b) => b.value - a.value).map((h) => (
                    <tr key={h.symbol}>
                      <td><Link href={`/dashboard/stocks/${h.symbol}`} className="font-medium underline-offset-4 hover:underline">{h.symbol}</Link></td>
                      <td className="num">{h.quantity}</td><td className="num text-soft">{formatINR(h.avgPrice)}</td><td className="num">{formatINR(h.currentPrice)}</td>
                      <td className="num font-medium">{formatINR(h.value)}</td>
                      <td className="num"><Signed value={h.pnl} format={formatWholeINR} /></td><td className="num"><Signed value={h.pnlPercent} format={(n) => `${n.toFixed(1)}%`} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <RiskSplit risk={risk} />
          {risk.parts.length > 1 && <Together risk={risk} minute={minute} />}
          <Stress risk={risk} />
          <Mix key={risk.parts.map((p) => p.symbol).sort().join()} risk={risk} cash={account.availableCash} minute={minute} />
        </>
      )}

      {closed.length > 0 && (
        <Section title="Sales" note="Each sale against the average price you had paid by then.">
          <div className="overflow-x-auto">
            <table className="table-plain">
              <thead><tr><th>Date</th><th>Stock</th><th className="num">Shares</th><th className="num">Average cost</th><th className="num">Sold at</th><th className="num">Gain</th></tr></thead>
              <tbody>{closed.map((c) => (
                <tr key={c.id}><td>{formatDate(c.timestamp)}</td><td className="font-medium">{c.symbol}</td><td className="num">{c.quantity}</td><td className="num text-soft">{formatINR(c.cost)}</td><td className="num">{formatINR(c.price)}</td><td className="num"><Signed value={c.profit} format={formatINR} /></td></tr>
              ))}</tbody>
            </table>
          </div>
        </Section>
      )}
    </>
  );
}

function RiskSplit({ risk }: { risk: PortfolioRisk }) {
  const most = Math.max(...risk.parts.flatMap((p) => [p.weight, p.riskShare]));
  const top = risk.parts[0];
  const calm = [...risk.parts].sort((a, b) => a.riskShare - a.weight - (b.riskShare - b.weight))[0];
  return (
    <Section id="risk" title="Where your risk comes from" note="Your money and your risk are rarely split the same way. A holding adds more risk when it swings hard and moves in step with the rest.">
      <div className="mb-2 flex gap-5 text-sm text-soft">
        <span className="inline-flex items-center gap-2"><span className="h-2 w-4 bg-c1" />Share of money</span>
        <span className="inline-flex items-center gap-2"><span className="h-2 w-4 bg-c2" />Share of risk</span>
      </div>
      <div>
        {risk.parts.map((p) => (
          <div key={p.symbol} className="grid grid-cols-[6.6rem_1fr] items-center gap-x-4 border-t border-line py-3 sm:grid-cols-[8rem_1fr_11rem]">
            <Link href={`/dashboard/stocks/${p.symbol}`} className="text-[15px] font-medium underline-offset-4 hover:underline">{p.symbol}</Link>
            <div className="space-y-1">
              {[{ v: p.weight, c: "rgb(var(--c1))" }, { v: p.riskShare, c: "rgb(var(--c2))" }].map((b, i) => (
                <div key={i} className="grid grid-cols-[1fr_2.8rem] items-center gap-3">
                  <Bar value={Math.max(b.v, 0) / most} color={b.c} className="bg-transparent" />
                  <span className="text-right text-sm tabular-nums">{formatPercent(b.v, 0)}</span>
                </div>
              ))}
            </div>
            <div className="hidden text-right text-sm text-soft sm:block">Volatility {formatPercent(p.volatility, 0)}<br />Beta {p.beta.toFixed(2)}</div>
          </div>
        ))}
      </div>
      {risk.parts.length > 1 && (
        <p className="mt-5 max-w-3xl leading-relaxed text-soft">
          <span className="text-ink">{top.symbol} is {formatPercent(top.weight, 0)} of the money and {formatPercent(top.riskShare, 0)} of the risk.</span>{" "}
          {calm.symbol !== top.symbol && calm.riskShare < calm.weight && <>{calm.symbol} works the other way: {formatPercent(calm.weight, 0)} of the money, {formatPercent(Math.max(calm.riskShare, 0), 0)} of the risk. </>}
          Holding them together makes your stocks swing {formatPercent(risk.diversification, 0)} less than they would if they all moved in step.
        </p>
      )}
    </Section>
  );
}

function Together({ risk, minute }: { risk: PortfolioRisk; minute: number }) {
  const names = risk.parts.map((p) => p.symbol);
  const values = useMemo(() => correlationMatrix(risk.parts.map((p) => p.symbol), minute), [risk, minute]);
  let pair = { a: names[0], b: names[1], v: -2 };
  values.forEach((row, r) => row.forEach((v, c) => { if (c > r && v > pair.v) pair = { a: names[r], b: names[c], v }; }));
  return (
    <Section id="together" title="How they move together" note="1 means two stocks rise and fall in step. Near 0 means one tells you little about the other, which is what spreads risk.">
      <Heatmap names={names} values={values} />
      <p className="mt-4 text-soft"><span className="text-ink">{pair.a} and {pair.b} are the closest pair, at {pair.v.toFixed(2)}.</span> Swapping one of them for something less alike would spread your risk most.</p>
    </Section>
  );
}

function Stress({ risk }: { risk: PortfolioRisk }) {
  const [move, setMove] = useState(-20);
  const scenarios = [...FALLS.map((f) => ({ ...f, loss: stressLoss(risk, f.move) })), { name: "Your own test", move: move / 100, loss: stressLoss(risk, move / 100) }];
  const worst = risk.total;
  return (
    <Section id="stress" title="If the market fell" note="Each holding is moved by its beta times the market's fall. In a real crash stocks tend to move together more than usual, so treat these as mild.">
      <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          {scenarios.map((s) => (
            <div key={s.name} className={cn("grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 border-t border-line py-3.5 sm:grid-cols-[13rem_1fr_7rem]", s.name === "Your own test" && "font-medium")}>
              <span>{s.name} <span className="text-soft">{formatPercent(s.move, 0)}</span></span>
              <Bar value={-s.loss / worst} color="rgb(var(--c2))" className="order-last col-span-2 self-center sm:order-none sm:col-span-1" />
              <span className="text-right tabular-nums">−{formatWholeINR(-s.loss)}</span>
            </div>
          ))}
        </div>
        <div>
          <Slider label="Market falls by" value={-move} min={5} max={70} step={5} onChange={(v) => setMove(-v)} format={(v) => `${v}%`} />
          <p className="mt-4 leading-relaxed text-soft">
            You would have about <span className="font-medium text-ink">{formatWholeINR(risk.total + scenarios[3].loss)}</span> left, a fall of {formatPercent(-scenarios[3].loss / risk.total)}. To get back to today you would then need a rise of {formatPercent(risk.total / (risk.total + scenarios[3].loss) - 1)}.
          </p>
        </div>
      </div>
    </Section>
  );
}

function Mix({ risk, cash, minute }: { risk: PortfolioRisk; cash: number; minute: number }) {
  const total = risk.total;
  const current = useMemo(() => Object.fromEntries(risk.parts.map((p) => [p.symbol, Math.round((p.value / risk.total) * 100)])), [risk]);
  const [chosen, setChosen] = useState<Record<string, number> | null>(null);
  const weights = chosen ?? current;
  const names = Object.keys(weights).sort();
  const used = names.reduce((sum, n) => sum + weights[n], 0);

  const next = useMemo(
    () => (chosen ? portfolioRisk(Object.entries(chosen).map(([symbol, w]) => ({ symbol, value: (total * w) / 100 })), total * (1 - used / 100), minute) : risk),
    [chosen, total, used, minute, risk]
  );
  const change = (name: string, value: number) => setChosen({ ...weights, [name]: Math.min(value, 100 - (used - weights[name])) });
  const spread = (score: (symbol: string) => number) => {
    const invested = used || 100;
    const sum = names.reduce((s, n) => s + score(n), 0);
    setChosen(Object.fromEntries(names.map((n) => [n, Math.floor((invested * score(n)) / sum)])));
  };
  const vol = (symbol: string) => risk.parts.find((p) => p.symbol === symbol)!.volatility;
  const rows = [
    { name: "Volatility", was: formatPercent(risk.volatility), will: formatPercent(next?.volatility ?? 0) },
    { name: "Beta", was: risk.beta.toFixed(2), will: (next?.beta ?? 0).toFixed(2) },
    { name: "A bad day, 1 in 20", was: formatLoss(risk.dayVar), will: formatLoss(next?.dayVar ?? 0) },
    { name: "Spread like", was: `${risk.effectiveHoldings.toFixed(1)} stocks`, will: `${(next?.effectiveHoldings ?? 0).toFixed(1)} stocks` },
    { name: "Cash", was: formatWholeINR(cash), will: formatWholeINR(chosen ? total * (1 - used / 100) : cash) },
  ];

  return (
    <Section id="mix" title="Try a different mix" note="Move the shares and watch the risk change. Nothing is bought or sold here.">
      <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            <button className="btn-line min-h-[38px] px-3 text-sm" onClick={() => spread(() => 1)}>Equal amounts</button>
            <button className="btn-line min-h-[38px] px-3 text-sm" onClick={() => spread((s) => 1 / vol(s))}>Less in the ones that swing most</button>
            {chosen && <button className="px-3 text-sm text-soft underline-offset-4 hover:underline" onClick={() => setChosen(null)}>Back to what you hold</button>}
          </div>
          <div className="grid gap-x-10 sm:grid-cols-2">
            {names.map((name) => <Slider key={name} label={name} value={weights[name]} min={0} max={100} step={1} onChange={(v) => change(name, v)} format={(v) => `${v}%`} />)}
          </div>
        </div>
        <table className="self-start text-[15px] tabular-nums">
          <thead><tr className="text-sm text-soft"><th className="pb-2 text-left font-medium">Measure</th><th className="pb-2 text-right font-medium">Now</th><th className="pb-2 text-right font-medium">This mix</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.name} className="border-t border-line"><th scope="row" className="py-2.5 text-left font-normal text-soft">{r.name}</th><td className="text-right text-soft">{r.was}</td><td className="text-right font-medium">{r.will}</td></tr>)}</tbody>
        </table>
      </div>
    </Section>
  );
}
