"use client";

import { useEffect, useRef } from "react";
import type { Point } from "@/lib/curve";
import { cn } from "@/lib/utils";

type Rgb = [number, number, number];
type Colours = [Rgb, Rgb, Rgb];
type Frame = { ctx: CanvasRenderingContext2D; w: number; h: number; t: number; scroll: number; colours: Colours };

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
function drawBreaker({ ctx, w, h, t, scroll, colours }: Frame) {
  const narrow = w < 720;
  const slices = narrow ? 60 : 104;
  const steps = narrow ? 80 : 130;
  const lip = LIP_STARTS / (PROFILE.length - 1);
  for (let i = 0; i < slices; i++) {
    const z = i / (slices - 1);
    const swell = 0.5 + 0.5 * Math.sin(z * 2.7 - 0.9 + t * 0.13);
    const reach = lip + (1 - lip) * smooth(0.12 + 0.95 * swell + scroll * 0.3);
    const size = h * (narrow ? 0.13 : 0.19) * (0.7 + 1.05 * z) * (0.72 + 0.38 * swell);
    const ox = w * (narrow ? 0.92 : 0.93) - z * w * (narrow ? 0.42 : 0.27);
    const oy = h * (narrow ? 0.3 : 0.4) + z * h * (narrow ? 0.2 : 0.4);
    ctx.beginPath();
    for (let s = 0; s <= steps; s++) {
      const u = (s / steps) * reach;
      const [px, py] = profileAt(u);
      const ripple = 0.03 * Math.sin(u * 26 + z * 9 - t * 0.8) * (1 - u) ** 2;
      const x = ox + size * px;
      const y = oy + size * (py + ripple);
      if (s) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    const heavy = i % 13 === 0 || i === slices - 1;
    ctx.strokeStyle = css(ramp(colours, smooth(z)), heavy ? 0.95 : 0.42);
    ctx.lineWidth = heavy ? 1.5 : 0.8;
    ctx.stroke();
  }
}

function readColours(element: HTMLElement): Colours {
  const style = getComputedStyle(element);
  const read = (name: string) => style.getPropertyValue(name).trim().split(/\s+/).map(Number) as Rgb;
  return [read("--r1"), read("--r2"), read("--r3")];
}

/** The moving line drawing. Decorative: it stops when out of sight or when less motion is asked for. */
export function WaveField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let colours = readColours(canvas);
    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = true;
    let scroll = 0;
    const began = performance.now();

    const paint = (now: number) => {
      const goal = Math.min(Math.max(window.scrollY / Math.max(height, 1), 0), 1);
      scroll += (goal - scroll) * 0.12;
      ctx.clearRect(0, 0, width, height);
      ctx.lineJoin = "round";
      drawBreaker({ ctx, w: width, h: height, t: still.matches ? 12 : 12 + (now - began) / 1000, scroll: still.matches ? 0 : scroll, colours });
    };
    const loop = (now: number) => {
      paint(now);
      frame = visible && !still.matches ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };

    const size = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      colours = readColours(canvas);
      paint(performance.now());
      start();
    });
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    size.observe(canvas);
    sight.observe(canvas);
    still.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      sight.disconnect();
      still.removeEventListener("change", start);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={cn("pointer-events-none block h-full w-full", className)} />;
}
