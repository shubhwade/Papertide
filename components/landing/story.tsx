"use client";

import { useEffect, useRef, useState } from "react";
import { useScene, type SceneFrame } from "@/components/visual/use-scene";
import { returnsOf } from "@/lib/analytics";
import { getHistory, STOCKS } from "@/lib/market";
import { flush } from "@/lib/type";
import { cn } from "@/lib/utils";

export type Step = { word: string; title: string; text: string; caption: string };

const POINTS = 110;
const smooth = (k: number) => {
  const x = Math.min(Math.max(k, 0), 1);
  return x * x * (3 - 2 * x);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

// How long each line of the page is, with short lines where a paragraph ends.
const LENGTHS = [0.52, 0, 1, 0.97, 0.99, 0.95, 0.6, 0, 0.98, 1, 0.96, 0.99, 0.42, 0, 1, 0.95, 0.98, 1, 0.97, 0.7, 0, 0.99, 0.96, 0.33];

type Line = { year: number[]; days: number[] };
let lines: Line[] | null = null;

/** Every company's past year, and how often it moved by each amount in a day. */
function measure(): Line[] {
  const measured = STOCKS.map(({ symbol }) => {
    const prices = getHistory(symbol, 366).map((close) => close.price);
    const moves = returnsOf(prices);
    const year = Array.from({ length: POINTS }, (_, p) => Math.log(prices[Math.round((p / (POINTS - 1)) * (prices.length - 1))] / prices[0]));
    const days = Array.from({ length: POINTS }, (_, p) => {
      const at = (p / (POINTS - 1) - 0.5) * 0.1;
      return moves.reduce((sum, move) => sum + Math.exp(-(((move - at) / 0.0032) ** 2)), 0);
    });
    return { year, days };
  });
  // Calm companies have tall, narrow hills. The wildest is at the front.
  return measured.sort((a, b) => Math.max(...b.days) - Math.max(...a.days));
}

/** The same 24 lines as a page of text, a year of prices, and the spread of daily moves. */
function drawStory({ ctx, w, h, t, still, read }: SceneFrame, stage: number) {
  lines ??= measure();
  const [blue, rose, ground] = [read("--c1"), read("--c2"), read("--inset")];
  const count = lines.length;
  const tallest = Math.max(...lines.map((line) => Math.max(...line.days)));
  const swing = Math.max(...lines.flatMap((line) => line.year.map(Math.abs)));
  const drawn = still ? 1 : smooth(t / 1.8);

  lines.forEach((line, i) => {
    // The lines change one after another, so the page seems to be carried off.
    const lag = (i / count) * 0.35;
    const trade = smooth((stage - lag) / 0.65);
    const know = smooth((stage - 1 - lag) / 0.65);
    const front = i === count - 1;
    const row = (i + 0.5) / count;
    const pageY = h * (0.04 + 0.92 * row);
    const hillY = h * (0.27 + 0.7 * row);
    const length = mix(LENGTHS[i], 1, trade);
    const thick = mix(i === 0 ? 3.4 : 1.5, front ? 2 : 1, trade);
    const tide = still ? 0 : Math.sin(t * 0.7 + i * 0.35);

    ctx.beginPath();
    for (let p = 0; p < POINTS; p++) {
      const k = p / (POINTS - 1);
      if (k > drawn) break;
      const page = pageY + Math.sin(k * 7 + t * 0.8 + i * 0.3) * (still ? 0 : 0.7);
      const year = h * 0.52 - (line.year[p] / swing) * h * 0.46 + tide * k * 1.6;
      const hill = hillY - (line.days[p] / tallest) * h * (0.24 + 0.015 * tide);
      ctx.lineTo(1 + k * length * (w - 2), mix(mix(page, year, trade), hill, know));
    }
    if (know > 0.02) {
      // Each hill hides the ones behind it.
      ctx.save();
      ctx.lineTo(w - 1, hillY + 2);
      ctx.lineTo(1, hillY + 2);
      ctx.fillStyle = `rgb(${ground.join(" ")} / ${know * 0.92})`;
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      for (let p = 0; p < POINTS; p++) {
        const k = p / (POINTS - 1);
        const year = h * 0.52 - (line.year[p] / swing) * h * 0.46 + tide * k * 1.6;
        const hill = hillY - (line.days[p] / tallest) * h * (0.24 + 0.015 * tide);
        ctx.lineTo(1 + k * (w - 2), mix(year, hill, know));
      }
    }
    if (length < 0.02) return;
    const colour = front ? rose.map((c, n) => mix(blue[n], c, trade)) : blue;
    const alpha = front ? mix(0.5, 1, trade) : i === 0 ? mix(1, 0.6, trade) : mix(0.42, 0.55, trade);
    ctx.strokeStyle = `rgb(${colour.map(Math.round).join(" ")} / ${alpha * smooth(length * 8)})`;
    ctx.lineWidth = thick;
    ctx.lineCap = "round";
    ctx.stroke();
  });
}

/** Three steps beside one drawing, which turns into the next as the page scrolls. */
export function Story({ steps }: { steps: Step[] }) {
  const list = useRef<HTMLOListElement>(null);
  const stage = useRef({ goal: 0, now: 0 });
  const [active, setActive] = useState(0);

  const canvas = useScene((frame) => {
    const s = stage.current;
    s.now = frame.still ? Math.round(s.goal) : s.now + (s.goal - s.now) * 0.09;
    drawStory(frame, s.now);
  });

  useEffect(() => {
    const update = () => {
      const items = [...(list.current?.children ?? [])];
      if (!items.length) return;
      // Text is read in the middle on wide screens, and below the drawing on phones.
      const eye = window.innerHeight * (window.innerWidth < 1024 ? 0.74 : 0.5);
      const middles = items.map((item) => {
        const box = item.getBoundingClientRect();
        return box.top + box.height / 2;
      });
      let goal = 0;
      for (let i = 0; i < middles.length - 1; i++) {
        const k = (eye - middles[i]) / (middles[i + 1] - middles[i]);
        // Rest for a while on each picture before moving on.
        if (k > 0) goal = i + smooth((k - 0.22) / 0.56);
      }
      stage.current.goal = goal;
      setActive(Math.round(goal));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="site-width grid gap-x-20 py-24 sm:py-32 lg:grid-cols-[1.12fr_1fr] lg:py-0">
      <div className="max-lg:contents lg:sticky lg:top-[72px] lg:flex lg:h-[calc(100svh-72px)] lg:flex-col lg:justify-center lg:py-10">
        <h2 className="text-[clamp(2.2rem,5vw,4.4rem)] font-semibold leading-[0.98] tracking-[-0.05em]">
          {steps.map((step, i) => (
            <span key={step.word} style={flush(step.word)} className={cn("block transition-colors duration-500", i !== active && "text-ink/25")}>{step.word}{" "}</span>
          ))}
        </h2>
        <div className="z-10 bg-inset max-lg:sticky max-lg:top-[72px] max-lg:-mx-1 max-lg:px-1 max-lg:pb-4 max-lg:pt-8 lg:mt-10">
          <canvas ref={canvas} aria-hidden className="block h-[33svh] w-full lg:h-[min(46svh,460px)]" />
          <p aria-hidden className="relative mt-4 h-[1.5em] text-[15px] text-soft">
            {steps.map((step, i) => (
              <span key={step.word} className={cn("absolute inset-0 transition-opacity duration-500", i !== active && "opacity-0")}>{step.caption}</span>
            ))}
          </p>
        </div>
      </div>
      <ol ref={list} className="lg:py-[12svh]">
        {steps.map((step, i) => (
          <li key={step.title} className="flex min-h-[46svh] flex-col justify-center lg:min-h-[76svh]">
            <div className={cn("border-t pt-6 transition-colors duration-500", i === active ? "border-ink/80" : "border-ink/20")}>
              <h3 className="text-[clamp(1.5rem,2.3vw,2.1rem)] font-semibold leading-tight tracking-[-0.035em]">{step.title}</h3>
              <p className="mt-4 max-w-lg text-[1.12rem] leading-relaxed text-soft">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
