"use client";

import { useMemo, useState } from "react";
import { LineChart } from "@/components/charts/line-chart";
import { Signed } from "@/components/app/parts";
import { useQuotes } from "@/hooks/use-quotes";
import { formatDate, formatINR, formatMonth, formatPercent, formatWholeINR } from "@/lib/format";
import { stockStats } from "@/lib/analytics";
import { getHistory } from "@/lib/market";
import { cn } from "@/lib/utils";

const SHOWN = ["TITAN", "TCS", "RELIANCE", "TATAMOTORS"];
const SPEND = 10_000;

/** A working corner of the simulator: pick a company and see its year. */
export function MarketScene() {
  const quotes = useQuotes();
  const [symbol, setSymbol] = useState(SHOWN[0]);
  const ready = quotes.length > 0;
  const { history, stats } = useMemo(
    () => (ready ? { history: getHistory(symbol, 366), stats: stockStats(symbol) } : { history: [], stats: null }),
    [symbol, ready]
  );
  const quote = quotes.find((q) => q.symbol === symbol);

  return (
    <div className="grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-16">
      <div role="group" aria-label="Choose a company" className="grid grid-cols-2 content-start gap-x-6 lg:block">
        {SHOWN.map((name) => {
          const q = quotes.find((item) => item.symbol === name);
          return (
            <button
              key={name}
              aria-pressed={name === symbol}
              onClick={() => setSymbol(name)}
              className={cn("flex w-full flex-col border-t py-4 text-left transition-colors", name === symbol ? "border-ink" : "border-line text-soft hover:border-ink/40 hover:text-ink")}
            >
              <span className="text-[1.05rem] font-medium">{q?.name ?? name}</span>
              <span className="mt-1 flex min-h-[1.4em] gap-3 text-[15px] tabular-nums">
                {q && <>{formatINR(q.price)} <Signed value={q.changePercent} format={(n) => `${n.toFixed(2)}%`} /></>}
              </span>
            </button>
          );
        })}
      </div>
      <div className="min-w-0">
        <div className="min-h-[340px]">
          {history.length > 0 && quote && (
            <LineChart
              x={history.map((h) => h.time)}
              series={[{ name: quote.name, color: "rgb(var(--c1))", values: history.map((h) => h.price), fill: true, width: 2 }]}
              height={340}
              formatX={formatMonth}
              formatXFull={formatDate}
              formatY={formatINR}
              formatTick={formatWholeINR}
              label={`${quote.name}, simulated price over the past year`}
            />
          )}
        </div>
        {stats && (
          <p className="mt-6 max-w-2xl text-[1.15rem] leading-relaxed text-soft">
            <span className="text-ink">{formatWholeINR(SPEND)}</span> put in a year ago would be{" "}
            <span className="font-medium text-ink">{formatWholeINR(SPEND * (1 + stats.yearReturn))}</span> today. On the way, it was down{" "}
            <span className="font-medium text-ink">{formatPercent(-stats.drawdown.depth, 0)}</span> from its best point. Simulated prices.
          </p>
        )}
      </div>
    </div>
  );
}
