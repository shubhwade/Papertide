"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { LineChart } from "@/components/charts/line-chart";
import { Signed } from "@/components/app/parts";
import { useQuotes } from "@/hooks/use-quotes";
import { wantsLessMotion } from "@/hooks/use-seen";
import { formatDate, formatINR, formatMonth, formatPercent, formatWholeINR } from "@/lib/format";
import { stockStats } from "@/lib/analytics";
import { getHistory } from "@/lib/market";
import { cn } from "@/lib/utils";

const SHOWN = ["TITAN", "TCS", "RELIANCE", "TATAMOTORS"];
const SPEND = 10_000;
const SECONDS = 10;

/** A working corner of the simulator: pick a company and its year plays out. */
export function MarketScene() {
  const quotes = useQuotes();
  const [symbol, setSymbol] = useState(SHOWN[0]);
  const ready = quotes.length > 0;
  const { history, stats } = useMemo(
    () => (ready ? { history: getHistory(symbol, 366), stats: stockStats(symbol) } : { history: [], stats: null }),
    [symbol, ready]
  );
  const quote = quotes.find((q) => q.symbol === symbol);

  const box = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);

  // The year starts by itself the first time it is seen.
  useEffect(() => {
    if (!box.current || wantsLessMotion()) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setProgress(0);
      setPlaying(true);
    }, { threshold: 0.45 });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const passed = Math.min(now - last, 100) / 1000 / SECONDS;
      last = now;
      setProgress((p) => Math.min(p + passed, 1));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const running = playing && progress < 1;
  const choose = (name: string) => {
    setSymbol(name);
    if (wantsLessMotion()) return;
    setProgress(0);
    setPlaying(true);
  };
  const toggle = () => {
    if (progress >= 1) setProgress(0);
    setPlaying(!running);
  };

  const day = Math.floor(progress * (history.length - 1));
  const best = Math.max(...history.slice(0, day + 1).map((h) => h.price));
  const worth = history.length ? (SPEND * history[day].price) / history[0].price : SPEND;

  return (
    <div className="grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-16">
      <div role="group" aria-label="Choose a company" className="grid grid-cols-2 content-start gap-x-6 lg:block">
        {SHOWN.map((name) => {
          const q = quotes.find((item) => item.symbol === name);
          return (
            <button
              key={name}
              aria-pressed={name === symbol}
              onClick={() => choose(name)}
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
      <div ref={box} className="min-w-0">
        {history.length > 0 && (
          <div className="mb-5 flex items-end justify-between gap-6">
            <div aria-hidden={running}>
              <p className="text-[15px] tabular-nums text-soft">{formatWholeINR(SPEND)} by {formatDate(history[day].time)}</p>
              <p className="mt-1.5 flex flex-wrap items-baseline gap-x-4 text-[clamp(2.1rem,4.2vw,3.4rem)] font-semibold leading-none tracking-[-0.05em] tabular-nums">
                {formatWholeINR(worth)}
                <span className="text-[1.05rem] font-medium tracking-normal"><Signed value={worth / SPEND - 1} format={(n) => formatPercent(n)} /></span>
              </p>
            </div>
            <button type="button" onClick={toggle} className="btn-line w-[112px] shrink-0">
              {running ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
              {running ? "Pause" : progress < 1 ? "Play" : "Replay"}
            </button>
          </div>
        )}
        <div className="min-h-[340px]">
          {history.length > 0 && quote && (
            <LineChart
              x={history.map((h) => h.time)}
              series={[{ name: quote.name, color: "rgb(var(--c1))", values: history.map((h) => h.price), fill: true, width: 2 }]}
              height={340}
              progress={progress}
              formatX={formatMonth}
              formatXFull={formatDate}
              formatY={formatINR}
              formatTick={formatWholeINR}
              label={`${quote.name}, simulated price over the past year`}
            >
              {/* The handle is 16px wide, so it needs 8px more than the plot at each end. */}
              <input
                type="range" min={0} max={1000} value={Math.round(progress * 1000)}
                onChange={(e) => { setPlaying(false); setProgress(Number(e.target.value) / 1000); }}
                aria-label="Day of the year" aria-valuetext={formatDate(history[day].time)}
                style={{ "--ends": "8px", "--fill": `calc(8px + ${progress} * (100% - 16px))` } as React.CSSProperties}
                className="-ml-2 mt-3 !w-[calc(100%+16px)] text-brand"
              />
            </LineChart>
          )}
        </div>
        {stats && (
          <p className="mt-4 min-h-[5.2em] max-w-2xl text-[1.15rem] leading-relaxed text-soft sm:min-h-[3.4em]">
            {progress < 1 ? (
              best > history[day].price * 1.03
                ? <>Right now it is <span className="font-medium tabular-nums text-ink">{formatPercent(1 - history[day].price / best, 0)}</span> below its best point. Would you still be holding?</>
                : <>It is close to its best point so far.</>
            ) : (
              <>The year is over. On the way, it was down <span className="font-medium text-ink">{formatPercent(-stats.drawdown.depth, 0)}</span> from its best point. Simulated prices.</>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
