"use client";

import { useEffect, useRef } from "react";
import type { Point } from "@/lib/curve";
import { useScene } from "./use-scene";
import { cn } from "@/lib/utils";

type Rgb = [number, number, number];
type Colours = [Rgb, Rgb, Rgb];
type Frame = {
  ctx: CanvasRenderingContext2D; w: number; h: number; t: number; scroll: number; colours: Colours;
  /** How far the drawing has got, from 0 to 1. */
  drawn: number;
  /** Height of the pointer from 0 to 1, and how strongly it lifts the wave. */
  level: number; pull: number;
  /** Points of light running along the main lines. */
  glints: boolean;
};

const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const ramp = ([a, b, c]: [Rgb, Rgb, Rgb], k: number) => (k < 0.5 ? mix(a, b, k * 2) : mix(b, c, k * 2 - 1));
const css = ([r, g, b]: Rgb, alpha = 1) => `rgba(${r | 0},${g | 0},${b | 0},${alpha})`;
const smooth = (k: number) => {
  const x = Math.min(Math.max(k, 0), 1);
  return x * x * (3 - 2 * x);
};

// Cross-section of a breaking wave in units of its size: up the long back, over the
// crest, then down and around the lip.
const PROFILE: Point[] = [
  [5.2, 0.12], [4.2, 0.02], [3.3, -0.12], [2.5, -0.34], [1.8, -0.68], [1.2, -1.08], [0.65, -1.45], [0.1, -1.7],
  [-0.48, -1.76], [-1.0, -1.58], [-1.34, -1.2], [-1.38, -0.76], [-1.12, -0.44], [-0.74, -0.38], [-0.48, -0.6],
  [-0.52, -0.88], [-0.74, -0.98],
];
const LIP_STARTS = 7;

function profileAt(u: number): Point {
  const p = Math.min(Math.max(u, 0), 1) * (PROFILE.length - 1);
  const i = Math.min(Math.floor(p), PROFILE.length - 2);
  const k = p - i;
  const [a, b, c, d] = [PROFILE[Math.max(i - 1, 0)], PROFILE[i], PROFILE[i + 1], PROFILE[Math.min(i + 2, PROFILE.length - 1)]];
  const at = (n: 0 | 1) =>
    0.5 * (2 * b[n] + (c[n] - a[n]) * k + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * k * k + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * k ** 3);
  return [at(0), at(1)];
}

/** One wave rising and curling over, built from slices like the ribs of a boat. */
function drawBreaker({ ctx, w, h, t, scroll, colours, drawn, level, pull, glints }: Frame) {
  ctx.lineJoin = "round";
  const narrow = w < 720;
  const slices = narrow ? 60 : 104;
  const steps = narrow ? 80 : 130;
  const lip = LIP_STARTS / (PROFILE.length - 1);
  for (let i = 0; i < slices; i++) {
    const z = i / (slices - 1);
    // The far lines are drawn first, and the rest follow towards the front.
    const shown = smooth((drawn * 1.6 - z) / 0.6);
    if (shown <= 0) break;
    const lift = pull * 0.22 * Math.exp(-(((z - level) / 0.22) ** 2));
    const swell = 0.5 + 0.5 * Math.sin(z * 2.7 - 0.9 + t * 0.13) + lift;
    const reach = lip + (1 - lip) * smooth(0.12 + 0.95 * swell + scroll * 0.3);
    const size = h * (narrow ? 0.13 : 0.19) * (0.7 + 1.05 * z) * (0.72 + 0.38 * swell);
    const ox = w * (narrow ? 0.92 : 0.93) - z * w * (narrow ? 0.42 : 0.27);
    const oy = h * (narrow ? 0.3 : 0.4) + z * h * (narrow ? 0.2 : 0.4);
    const place = (u: number): Point => {
      const [px, py] = profileAt(u);
      const ripple = 0.03 * Math.sin(u * 26 + z * 9 - t * 0.8) * (1 - u) ** 2;
      return [ox + size * px, oy + size * (py + ripple)];
    };
    ctx.beginPath();
    for (let s = 0; s <= steps; s++) {
      const [x, y] = place((s / steps) * reach * shown);
      if (s) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    const heavy = i % 13 === 0 || i === slices - 1;
    ctx.strokeStyle = css(ramp(colours, smooth(z)), heavy ? 0.95 : 0.42);
    ctx.lineWidth = heavy ? 1.5 : 0.8;
    ctx.stroke();
    if (glints && heavy && shown === 1) {
      const run = (t * 0.075 + i * 0.137) % 1;
      const [x, y] = place(run * reach);
      ctx.fillStyle = css(colours[2], Math.sin(run * Math.PI));
      ctx.beginPath();
      ctx.arc(x, y, narrow ? 1.8 : 2.4, 0, 7);
      ctx.fill();
    }
  }
}

let cached: Colours | null = null;

/** The moving line drawing. It draws itself first, then swells under the pointer and curls as the page scrolls. */
export function WaveField({ className }: { className?: string }) {
  const pointer = useRef({ level: 0.5, pull: 0, goal: 0.5, wants: 0, scroll: 0 });

  const ref = useScene(({ ctx, w, h, t, still, read }) => {
    const p = pointer.current;
    const goal = Math.min(Math.max(window.scrollY / Math.max(h, 1), 0), 1);
    p.scroll += (goal - p.scroll) * 0.12;
    p.level += (p.goal - p.level) * 0.06;
    p.pull += (p.wants - p.pull) * 0.04;
    cached ??= [read("--r1"), read("--r2"), read("--r3")];
    drawBreaker({ ctx, w, h, t: t + 12, drawn: still ? 2 : t / 2.4, scroll: still ? 0 : p.scroll, level: p.level, pull: still ? 0 : p.pull, glints: !still, colours: cached });
  });

  useEffect(() => {
    const box = ref.current?.closest("section, main");
    if (!box || !window.matchMedia("(hover: hover)").matches) return;
    const move = (event: Event) => {
      const area = box.getBoundingClientRect();
      pointer.current.goal = ((event as PointerEvent).clientY - area.top) / area.height;
      pointer.current.wants = 1;
    };
    const leave = () => { pointer.current.wants = 0; };
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    return () => {
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
    };
  }, [ref]);

  return <canvas ref={ref} aria-hidden className={cn("pointer-events-none block h-full w-full", className)} />;
}
