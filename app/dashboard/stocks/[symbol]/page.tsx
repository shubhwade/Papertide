"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Choice, Loading, PageHead, Section, Signed } from "@/components/app/parts";
import { LineChart, type Series } from "@/components/charts/line-chart";
import { Bar } from "@/components/trade/bar";
import { OrderTicket } from "@/components/trade/order-ticket";
import { useAccount } from "@/hooks/use-account";
import { useApi } from "@/hooks/use-api";
import { correlationMatrix, drawdowns, movingAverage, stockStats } from "@/lib/analytics";
import { api } from "@/lib/api";
import { formatDate, formatDay, formatINR, formatMonth, formatPercent, formatWholeINR } from "@/lib/format";
import { getHistory, getIndexHistory, getStock, INDEX_NAME, priceAt, STOCKS } from "@/lib/market";

const RANGES = [
  { value: 1, label: "Today" },
  { value: 31, label: "1 month" },
  { value: 92, label: "3 months" },
  { value: 366, label: "1 year" },
  { value: 5000, label: "All" },
];
const VIEWS = [
  { value: "price", label: "Price" },
  { value: "trend", label: "Trend" },
  { value: "market", label: "Against the market" },
  { value: "fall", label: "Falls" },
] as const;
type View = (typeof VIEWS)[number]["value"];

const EXPLAIN: Record<View, string> = {
  price: "What one share cost.",
  trend: "Averages of the last 50 and 200 closes. They smooth out the noise, and always arrive late.",
  market: `Both start at 100, so you can see which grew more. ${INDEX_NAME} holds all 24 stocks in equal amounts.`,
  fall: "How far the price was below its highest close so far. This is what holding on felt like.",
};

const clock = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default function StockPage() {
  const symbol = String(useParams<{ symbol: string }>().symbol).toUpperCase();
  const stock = getStock(symbol);
  if (!stock) {
    return (
      <PageHead title="No such stock" action={<Link href="/dashboard/stocks" className="btn-primary">See all 24</Link>}>
        Papertide has 24 companies, and {symbol} isn&apos;t one of them.
      </PageHead>
    );
  }
  return <StockView key={symbol} symbol={symbol} />;
}

function StockView({ symbol }: { symbol: string }) {
  const stock = getStock(symbol)!;
  const state = useAccount();
  const { quotes, minute, account } = state;
  const { data: trades, reload: reloadTrades } = useApi(`trades-${symbol}`, () => api.stocks.transactions(100));
  const [range, setRange] = useState(366);
  const [view, setView] = useState<View>("price");
  const quote = quotes.find((q) => q.symbol === symbol);

  const chart = useMemo(() => {
    if (!minute) return null;
    if (range === 1) {
      const start = getHistory(symbol, 1, minute)[0].time;
      const step = Math.max(Math.floor((minute - start) / 180), 60_000);
      const times = Array.from({ length: Math.floor((minute - start) / step) + 1 }, (_, i) => start + i * step);
      return { x: times, series: [{ name: symbol, color: "rgb(var(--c1))", values: times.map((t) => priceAt(symbol, t)), fill: true, width: 2 }] as Series[] };
    }
    const all = getHistory(symbol, 5000, minute);
    const prices = [...all.map((h) => h.price), priceAt(symbol, minute)!];
    const times = [...all.map((h) => h.time), minute];
    const cut = <T,>(values: T[]) => values.slice(-range);
    const x = cut(times);
    const base: Series = { name: symbol, color: "rgb(var(--c1))", values: cut(prices), width: 2 };
    if (view === "trend") {
      return { x, series: [
        { ...base, width: 1.5 },
        { name: "50-day average", color: "rgb(var(--c2))", values: cut(movingAverage(prices, 50)), width: 2 },
        { name: "200-day average", color: "rgb(var(--c3))", values: cut(movingAverage(prices, 200)), width: 2 },
      ] };
    }
    if (view === "market") {
      const index = cut(getIndexHistory(5000, minute).map((h) => h.price));
      const days = x.slice(0, -1);
      const own = cut(prices).slice(0, -1);
      const level = index.slice(-days.length);
      return { x: days, series: [
        { ...base, values: own.map((p) => (100 * p) / own[0]) },
        { name: INDEX_NAME, color: "rgb(var(--c2))", values: level.map((p) => (100 * p) / level[0]), width: 2 },
      ] };
    }
    if (view === "fall") return { x, series: [{ ...base, name: "Below its high", color: "rgb(var(--c2))", values: cut(drawdowns(prices)) }] };
    return { x, series: [{ ...base, fill: true }] };
  }, [symbol, minute, range, view]);

  const stats = useMemo(() => (minute ? stockStats(symbol, minute) : null), [symbol, minute]);
  const pairs = useMemo(() => {
    if (!minute) return [];
    const names = STOCKS.map((s) => s.symbol as string);
    const row = correlationMatrix(names, minute)[names.indexOf(symbol)];
    return names.map((name, i) => ({ name, value: row[i] })).filter((p) => p.name !== symbol).sort((a, b) => b.value - a.value);
  }, [symbol, minute]);

  if (!quote || !chart || !stats) return <Loading />;

  const mine = (trades ?? []).filter((t) => t.stockSymbol === symbol);
  const held = account?.holdings.find((h) => h.symbol === symbol);
  const shown: View = range === 1 ? "price" : view;
  const markers = shown === "price"
    ? mine
        .map((t) => ({ at: new Date(t.timestamp).getTime(), value: t.price, color: t.type === "BUY" ? "rgb(var(--gain))" : "rgb(var(--loss))", label: `${t.type === "BUY" ? "Bought" : "Sold"} ${t.quantity} at ${formatINR(t.price)}` }))
        .filter((m) => m.at >= chart.x[0] && m.at <= chart.x[chart.x.length - 1] && Math.abs((priceAt(symbol, m.at) ?? 0) / m.value - 1) < 0.01)
    : [];
  const format = shown === "fall" ? (v: number) => formatPercent(v) : shown === "market" ? (v: number) => v.toFixed(1) : formatINR;
  const tick = shown === "fall" ? (v: number) => formatPercent(v, 0) : shown === "market" ? (v: number) => v.toFixed(0) : formatWholeINR;

  const behaviour = [
    { name: "Return over a year", value: formatPercent(stats.yearReturn), text: `Your money would have ${stats.yearReturn >= 0 ? "grown" : "shrunk"} from ₹10,000 to ${formatWholeINR(10_000 * (1 + stats.yearReturn))}.` },
    { name: "Volatility", value: formatPercent(stats.volatility), text: `In about two years out of three, expect a yearly result within ${formatPercent(stats.volatility, 0)} of its average.` },
    { name: "Beta", value: stats.beta.toFixed(2), text: `When the market fell 1%, it fell about ${stats.beta.toFixed(1)}% on average.` },
    { name: "Explained by the market", value: formatPercent(stats.marketShare, 0), text: `The other ${formatPercent(1 - stats.marketShare, 0)} of its movement came from its sector and the company itself. Holding other stocks can cancel that part.` },
    { name: "Deepest fall", value: formatPercent(stats.drawdown.depth, 0), text: `From its best close to the worst one after it. It then had to rise ${formatPercent(1 / (1 + stats.drawdown.depth) - 1, 0)} to get back.` },
    { name: "Sharpe ratio", value: stats.sharpe.toFixed(2).replace("-", "−"), text: `Return above a 6% deposit for each unit of risk. ${stats.sharpe < 0 ? "Below zero, the deposit did better." : stats.sharpe < 0.5 ? "This is low." : "Above 1 is rare for one stock."}` },
  ];

  return (
    <>
      <header>
        <Link href="/dashboard/stocks" className="text-[15px] text-soft underline-offset-4 hover:underline">Market</Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div>
            <h1 className="text-[2rem] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[2.6rem]">{stock.name}</h1>
            <p className="mt-2 text-soft">{symbol}, {stock.sector}. Simulated price.</p>
          </div>
          <div className="sm:text-right">
            <div className="text-[2rem] font-medium leading-none tracking-[-0.04em] tabular-nums sm:text-[2.6rem]">{formatINR(quote.price)}</div>
            <div className="mt-2"><Signed value={quote.change} format={formatINR} /> <Signed value={quote.changePercent} format={(n) => `${n.toFixed(2)}%`} className="mx-2" /> <span className="text-soft">today</span></div>
          </div>
        </div>
      </header>

      <div className="grid gap-x-12 gap-y-12 xl:grid-cols-[minmax(0,1fr)_348px]">
        <div className="min-w-0 space-y-14">
          <div>
            <div className="mb-5 flex flex-wrap justify-between gap-x-6 gap-y-2 border-y border-line py-2">
              <Choice label="What to show" value={shown} options={[...VIEWS]} onChange={(next) => { setView(next); if (range === 1) setRange(366); }} />
              <Choice label="Time range" value={range} options={RANGES} onChange={setRange} />
            </div>
            <LineChart
              x={chart.x}
              series={chart.series}
              markers={markers}
              references={shown === "price" && held && held.avgPrice > Math.min(...(chart.series[0].values as number[])) && held.avgPrice < Math.max(...(chart.series[0].values as number[])) ? [{ value: held.avgPrice, label: `You paid ${formatINR(held.avgPrice)}` }] : []}
              include={shown === "fall" ? [0] : []}
              height={400}
              formatX={range === 1 ? (t) => clock.format(t) : range > 100 ? formatMonth : formatDay}
              formatXFull={range === 1 ? (t) => clock.format(t) : formatDate}
              formatY={format}
              formatTick={tick}
              label={`${stock.name}: ${EXPLAIN[shown]}`}
            />
            <p className="mt-4 text-[15px] leading-relaxed text-soft">{EXPLAIN[shown]}{markers.length > 0 && " Dots mark your own trades: green for buys, red for sales."}</p>
          </div>

          <Section title="How it behaves" note="Measured from the last year of daily closes.">
            <dl className="grid gap-x-10 sm:grid-cols-2">
              {behaviour.map((item) => (
                <div key={item.name} className="border-t border-line py-4 first:border-0 sm:[&:nth-child(2)]:border-0">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="font-medium">{item.name}</dt>
                    <dd className="text-[1.3rem] font-medium tracking-[-0.03em] tabular-nums">{item.value}</dd>
                  </div>
                  <dd className="mt-1 text-[15px] leading-relaxed text-soft">{item.text}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 border-t border-line pt-5">
              <div className="flex justify-between text-[15px]"><span className="text-soft">Year&apos;s low {formatINR(stats.low)}</span><span className="text-soft">High {formatINR(stats.high)}</span></div>
              <div className="relative mt-3 h-px bg-ink/40"><span className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ground bg-c1" style={{ left: `${stats.rangePosition * 100}%` }} /></div>
              <p className="mt-3 text-sm text-soft">Today it is {formatPercent(stats.rangePosition, 0)} of the way up from the low.</p>
            </div>
          </Section>

          <Section title="What it moves with" note="Correlation of daily moves. 1 means in step and 0 means unrelated. To spread risk, add stocks from the right-hand list.">
            <div className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
              {[{ title: "Most like it", list: pairs.slice(0, 5) }, { title: "Least like it", list: pairs.slice(-5).reverse() }].map((group) => (
                <div key={group.title}>
                  <h3 className="mb-1 text-[15px] font-medium">{group.title}</h3>
                  {group.list.map((pair) => (
                    <Link key={pair.name} href={`/dashboard/stocks/${pair.name}`} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 border-b border-line py-2.5 text-[15px] hover:bg-inset">
                      <span>{pair.name}</span><Bar value={Math.max(pair.value, 0)} /><span className="text-right tabular-nums">{pair.value.toFixed(2).replace("-", "−")}</span>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </Section>

          {mine.length > 0 && (
            <Section title="Your trades in it">
              <div className="overflow-x-auto">
                <table className="table-plain">
                  <thead><tr><th>Date</th><th>Order</th><th className="num">Shares</th><th className="num">Price</th><th className="num">Total</th></tr></thead>
                  <tbody>{mine.map((t) => (
                    <tr key={t.id}><td>{formatDate(t.timestamp)}</td><td>{t.type === "BUY" ? "Buy" : "Sell"}</td><td className="num">{t.quantity}</td><td className="num">{formatINR(t.price)}</td><td className="num">{formatINR(t.price * t.quantity)}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            </Section>
          )}
        </div>

        <aside className="order-first space-y-6 xl:order-none xl:sticky xl:top-24 xl:self-start">
          <OrderTicket quote={quote} state={state} onPlaced={reloadTrades} />
          {held && (
            <dl className="text-[15px] tabular-nums">
              {[
                ["You own", `${held.quantity} worth ${formatWholeINR(held.value)}`],
                ["Average price", formatINR(held.avgPrice)],
              ].map(([k, v]) => <div key={k} className="flex justify-between border-b border-line py-2"><dt className="text-soft">{k}</dt><dd>{v}</dd></div>)}
              <div className="flex justify-between py-2"><dt className="text-soft">Gain so far</dt><dd><Signed value={held.pnl} format={formatINR} /></dd></div>
            </dl>
          )}
        </aside>
      </div>
    </>
  );
}
