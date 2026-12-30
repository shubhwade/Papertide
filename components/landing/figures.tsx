"use client";

import { useEffect, useRef } from "react";
import { Reveal } from "@/components/motion/reveal";
import { useScene, type SceneFrame } from "@/components/visual/use-scene";
import { useSeen } from "@/hooks/use-seen";
import { getHistory, STOCKS } from "@/lib/market";

const ease = (k: number) => 1 - (1 - Math.min(Math.max(k, 0), 1)) ** 3;
const rgb = (c: number[], alpha = 1) => `rgb(${c.join(" ")} / ${alpha})`;

/** The rosette engraved on banknotes, slowly turning. */
function money({ ctx, w, h, t, still, read }: SceneFrame) {
  const blue = read("--c1");
  const rose = read("--c2");
  const drawn = still ? 1 : ease(t / 2.2);
  const radius = h * 0.47;
  const small = w < 220;
  const rings = small ? 11 : 15;
  const turns = small ? 150 : 240;
  for (let r = 0; r < rings; r++) {
    const k = r / (rings - 1);
    ctx.beginPath();
    for (let s = 0; s <= turns * drawn; s++) {
      const a = (s / turns) * Math.PI * 2;
      const wave = Math.sin(a * 8 + k * Math.PI * 2.4 + t * 0.35) * 0.17;
      const size = radius * (0.4 + 0.42 * k + wave * (0.55 + 0.45 * k));
      const angle = a + t * 0.05;
      ctx.lineTo(radius + 2 + Math.cos(angle) * size, h / 2 + Math.sin(angle) * size);
    }
    ctx.strokeStyle = r % 7 === 0 ? rgb(rose, 0.9) : rgb(blue, 0.55);
    ctx.lineWidth = r % 7 === 0 ? 1.1 : 0.7;
    ctx.stroke();
  }
  // The same pattern runs out along the edge of the note.
  for (let line = 0; line < 9; line++) {
    ctx.beginPath();
    const from = radius * 2 + 14;
    for (let x = from; x <= from + (w - from) * drawn; x += 3) {
      const fade = Math.min((x - from) / 60, 1);
      ctx.lineTo(x, h / 2 + Math.sin(x * 0.045 + line * 0.7 - t * 0.6) * h * 0.2 * fade);
    }
    ctx.strokeStyle = rgb(blue, 0.3);
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
}

let paths: number[][] | null = null;
/** Three months of each company, starting from the same point. */
function companies({ ctx, w, h, t, still, read }: SceneFrame) {
  paths ??= STOCKS.map(({ symbol }) => {
    const prices = getHistory(symbol, 91).map((close) => close.price);
    return prices.map((price) => Math.log(price / prices[0]));
  });
  const blue = read("--c1");
  const rose = read("--c2");
  const lead = Math.floor(t / 2.2) % paths.length;
  const high = Math.max(...paths.flat());
  const low = Math.min(...paths.flat());
  paths.forEach((path, i) => {
    const drawn = (still ? 1 : ease((t - i * 0.05) / 2)) * (path.length - 1);
    if (drawn <= 0) return;
    const place = (n: number) => {
      const at = Math.floor(n);
      const value = path[at] + ((path[at + 1] ?? path[at]) - path[at]) * (n - at);
      return [(n / (path.length - 1)) * (w - 6), 4 + (h - 8) * (1 - (value - low) / (high - low))] as const;
    };
    const chosen = i === lead && !still;
    ctx.beginPath();
    for (let n = 0; n < drawn; n++) ctx.lineTo(...place(n));
    ctx.lineTo(...place(drawn));
    ctx.strokeStyle = chosen ? rgb(rose) : rgb(blue, 0.38);
    ctx.lineWidth = chosen ? 1.7 : 0.8;
    ctx.stroke();
    if (chosen) {
      ctx.beginPath();
      ctx.arc(...place(drawn), 2.8, 0, 7);
      ctx.fillStyle = rgb(rose);
      ctx.fill();
    }
  });
}

/** One stroke for each lesson, with a swell passing through them. */
function lessons({ ctx, w, h, t, still, read }: SceneFrame) {
  const blue = read("--c1");
  const rose = read("--c2");
  for (let i = 0; i < 30; i++) {
    const k = i / 29;
    const grown = still ? 1 : ease((t - i * 0.035) / 0.9);
    const swell = 0.5 + 0.5 * Math.sin(k * 5.2 - t * 0.9);
    const size = h * (0.2 + 0.24 * k + 0.5 * swell * (0.45 + 0.55 * k)) * grown;
    const x = 1 + k * (w - 4);
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x, h - size);
    ctx.strokeStyle = rgb(blue, 0.45 + 0.55 * swell);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, h - size, 1.7 * grown, 0, 7);
    ctx.fillStyle = swell > 0.93 ? rgb(rose) : rgb(blue, 0.45 + 0.55 * swell);
    ctx.fill();
  }
}

/** Falls hard, and comes back to exactly where it was. */
function nothingLost({ ctx, w, h, t, still, read }: SceneFrame) {
  const blue = read("--c1");
  const rose = read("--c2");
  const drawn = still ? 1 : ease(t / 1.6);
  const centre = still ? w * 0.6 : (((t * 0.11) % 1.5) - 0.25) * w;
  const wide = Math.min(w * 0.12, 42);
  for (let line = 0; line < 13; line++) {
    const depth = (line / 12) ** 1.2;
    const y = h * (0.16 + 0.4 * (line / 12));
    ctx.beginPath();
    for (let x = 0; x <= w * drawn; x += 2) {
      const d = (x - centre + line * 2.5) / wide;
      ctx.lineTo(x, y + h * 0.42 * depth * Math.exp(-d * d) - h * 0.1 * depth * Math.exp(-((d - 1.9) ** 2)));
    }
    ctx.strokeStyle = line === 12 ? rgb(rose) : rgb(blue, 0.3 + 0.3 * depth);
    ctx.lineWidth = line === 12 ? 1.6 : 0.8;
    ctx.stroke();
  }
}

const DRAWINGS = { money, companies, lessons, nothingLost };

function Drawing({ kind }: { kind: keyof typeof DRAWINGS }) {
  const ref = useScene(DRAWINGS[kind]);
  return <canvas ref={ref} aria-hidden className="block h-[92px] w-full sm:h-[124px]" />;
}

function CountUp({ value, prefix = "" }: { value: number; prefix?: string }) {
  const [seen, state] = useSeen<HTMLSpanElement>();
  const text = useRef<HTMLSpanElement>(null);
  const final = prefix + value.toLocaleString("en-IN");

  useEffect(() => {
    if (state !== "go" || !value) return;
    let frame = 0;
    const began = performance.now();
    const step = (now: number) => {
      const k = ease((now - began) / 1500);
      if (text.current) text.current.textContent = k < 1 ? prefix + Math.round(value * k).toLocaleString("en-IN") : final;
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [state, value, prefix, final]);

  return (
    <span ref={seen}>
      <span className="sr-only">{final}</span>
      <span ref={text} aria-hidden>{final}</span>
    </span>
  );
}

export function LandingFigures({ items }: { items: { kind: keyof typeof DRAWINGS; value: number; prefix?: string; label: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-14 sm:gap-x-8 lg:grid-cols-4">
      {items.map((item, i) => (
        <Reveal key={item.kind} order={i}>
          <Drawing kind={item.kind} />
          <span className="rule mt-6 block h-px bg-ink/80" />
          <p className="pt-5">
            <span className="block text-[clamp(1.95rem,4.4vw,3.9rem)] font-semibold leading-none tracking-[-0.055em] tabular-nums"><CountUp value={item.value} prefix={item.prefix} /></span>
            <span className="mt-3 block max-w-[15rem] leading-snug text-soft">{item.label}</span>
          </p>
        </Reveal>
      ))}
    </div>
  );
}
