"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Choice, Loading, PageHead, Section, Signed } from "@/components/app/parts";
import { LineChart } from "@/components/charts/line-chart";
import { Scatter } from "@/components/charts/scatter";
import { Sparkline } from "@/components/charts/sparkline";
import { Bar } from "@/components/trade/bar";
import { useAccount } from "@/hooks/use-account";
import { maxDrawdown, mean, returnsOf, annualVolatility, stockStats } from "@/lib/analytics";
import { formatChange, formatDate, formatDay, formatINR, formatMonth, formatPercent } from "@/lib/format";
import { getHistory, getIndexHistory, INDEX_NAME, SECTORS, STOCKS } from "@/lib/market";

const RANGES = [
  { value: 31, label: "1 month" },
  { value: 92, label: "3 months" },
  { value: 366, label: "1 year" },
  { value: 5000, label: "All" },
];

const COLUMNS = [
  { key: "price", label: "Price" },
  { key: "today", label: "Today" },
  { key: "yearReturn", label: "1 year" },
  { key: "volatility", label: "Volatility" },
  { key: "beta", label: "Beta" },
  { key: "fall", label: "Deepest fall" },
] as const;
type Key = (typeof COLUMNS)[number]["key"] | "symbol";

export default function MarketPage() {
  const router = useRouter();
  const { quotes, minute, account } = useAccount();
  const [range, setRange] = useState(366);
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("");
  const [sort, setSort] = useState<{ key: Key; down: boolean }>({ key: "symbol", down: false });

  const index = useMemo(() => (minute ? getIndexHistory(range, minute) : []), [range, minute]);
  const year = useMemo(() => {
    if (!minute) return null;
    return STOCKS.map((stock) => {
      const stats = stockStats(stock.symbol, minute)!;
      return { symbol: stock.symbol as string, name: stock.name as string, sector: stock.sector as string, ...stats, fall: stats.drawdown.depth, recent: getHistory(stock.symbol, 90, minute).filter((_, i) => i % 2 === 0).map((h) => h.price) };
    });
  }, [minute]);

  if (!year || !quotes.length) return <Loading />;

  const owned = new Set(account?.holdings.map((h) => h.symbol));
  const levels = index.map((p) => p.price);
  const fall = maxDrawdown(levels);
  const rows = year
    .map((s) => { const q = quotes.find((quote) => quote.symbol === s.symbol)!; return { ...s, price: q.price, today: q.changePercent }; })
    .filter((s) => (!sector || s.sector === sector) && `${s.symbol} ${s.name}`.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => {
      const [x, y] = [a[sort.key], b[sort.key]];
      return (typeof x === "string" ? x.localeCompare(y as string) : x - (y as number)) * (sort.down ? -1 : 1);
    });
  const sectors = SECTORS.map((name) => {
    const group = year.filter((s) => s.sector === name);
    return { name, count: group.length, value: mean(group.map((s) => s.yearReturn)) };
  }).sort((a, b) => b.value - a.value);
  const widest = Math.max(...sectors.map((s) => Math.abs(s.value)));
  const order = (key: Key) => setSort((s) => ({ key, down: s.key === key ? !s.down : key !== "symbol" }));
  const arrow = (key: Key) => (sort.key === key ? (sort.down ? "↓" : "↑") : "");
  const aria = (key: Key) => (sort.key === key ? (sort.down ? "descending" : "ascending") : "none") as "descending" | "ascending" | "none";

  return (
    <>
      <PageHead title="Market">24 well-known companies at simulated prices. They trade every day, around the clock.</PageHead>

      <Section
        title={INDEX_NAME}
        note="All 24 stocks in equal amounts, starting at 1,000 on the left edge."
        action={<Choice label="Time range" value={range} options={RANGES} onChange={setRange} />}
      >
        <LineChart
          x={index.map((p) => p.time)}
          series={[{ name: INDEX_NAME, color: "rgb(var(--c1))", values: levels, fill: true, width: 2 }]}
          height={300}
          formatX={range > 100 ? formatMonth : formatDay}
          formatXFull={formatDate}
          formatY={(v) => v.toLocaleString("en-IN", { maximumFractionDigits: 1 })}
          formatTick={(v) => v.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
          label={`${INDEX_NAME} index over time`}
        />
        <p className="mt-4 text-[15px] text-soft">
          Over this time it moved <span className="font-medium text-ink">{formatChange(levels.at(-1)! / levels[0] - 1)}</span>, with a deepest fall of <span className="font-medium text-ink">{formatPercent(-fall.depth)}</span> and volatility of <span className="font-medium text-ink">{formatPercent(annualVolatility(returnsOf(levels)))}</span> a year.
        </p>
      </Section>

      <div className="grid gap-x-14 gap-y-12 xl:grid-cols-[1.6fr_1fr]">
        <Section title="Was the risk worth it?" note="Each dot is a stock over the past year. Higher earned more, further right swung more. Your own holdings are larger. Pick a dot to open it.">
          <Scatter
            dots={year.map((s) => ({ id: s.symbol, x: s.volatility, y: s.yearReturn, strong: owned.has(s.symbol), color: owned.has(s.symbol) ? "rgb(var(--c2))" : undefined, detail: `${formatChange(s.yearReturn)} return, ${formatPercent(s.volatility)} volatility` }))}
            xLabel="Volatility a year"
            yLabel="Return over the year"
            format={(v) => formatPercent(v, 0)}
            onPick={(id) => router.push(`/dashboard/stocks/${id}`)}
            label="Return against volatility for all 24 stocks. The same figures are in the table below."
          />
        </Section>
        <Section title="Sectors over the year" note="Average return of the stocks in each.">
          <ul>
            {sectors.map((s) => (
              <li key={s.name}>
                <button onClick={() => { setSector(sector === s.name ? "" : s.name); document.getElementById("stocks")?.scrollIntoView({ behavior: "smooth" }); }} className="grid w-full grid-cols-[8.7rem_1fr_3.6rem] items-center gap-3 border-b border-line py-[9px] text-left text-[15px] hover:bg-inset">
                  <span className="truncate">{s.name}</span>
                  <Bar centred value={s.value / widest} color={s.value >= 0 ? "rgb(var(--c1))" : "rgb(var(--c2))"} />
                  <span className="text-right tabular-nums">{formatChange(s.value, 0)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <Section
        id="stocks"
        title="All stocks"
        action={
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a company" aria-label="Find a company" className="field sm:w-56" />
            <select value={sector} onChange={(e) => setSector(e.target.value)} aria-label="Sector" className="field sm:w-48">
              <option value="">All sectors</option>
              {SECTORS.map((name) => <option key={name}>{name}</option>)}
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="table-plain">
            <thead>
              <tr>
                <th aria-sort={aria("symbol")}><button onClick={() => order("symbol")}>Company {arrow("symbol")}</button></th>
                <th>90 days</th>
                {COLUMNS.map((c) => <th key={c.key} className="num" aria-sort={aria(c.key)}><button onClick={() => order(c.key)} className="hover:text-ink">{arrow(c.key)} {c.label}</button></th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.symbol} className="group">
                  <td>
                    <Link href={`/dashboard/stocks/${s.symbol}`} className="block underline-offset-4 group-hover:underline">
                      <span className="font-medium">{s.symbol}</span>
                      {owned.has(s.symbol) && <span className="ml-2 text-sm text-soft">You own this</span>}
                      <span className="block text-sm text-soft no-underline">{s.name}</span>
                    </Link>
                  </td>
                  <td><Sparkline values={s.recent} color={s.recent.at(-1)! >= s.recent[0] ? "rgb(var(--gain))" : "rgb(var(--loss))"} /></td>
                  <td className="num">{formatINR(s.price)}</td>
                  <td className="num"><Signed value={s.today} format={(n) => `${n.toFixed(2)}%`} /></td>
                  <td className="num"><Signed value={s.yearReturn} format={(n) => formatPercent(n)} /></td>
                  <td className="num">{formatPercent(s.volatility)}</td>
                  <td className="num">{s.beta.toFixed(2)}</td>
                  <td className="num">{formatPercent(s.fall, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="py-10 text-soft">No company matches. <button className="link text-ink" onClick={() => { setSearch(""); setSector(""); }}>Show all 24</button></p>}
        </div>
      </Section>
    </>
  );
}
