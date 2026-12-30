"use client";

import { useState } from "react";
import { useWidth } from "@/hooks/use-width";
import { ticksFor } from "@/lib/curve";

export type Dot = { id: string; x: number; y: number; color?: string; strong?: boolean; detail: string };

type Props = {
  dots: Dot[];
  xLabel: string;
  yLabel: string;
  format: (value: number) => string;
  height?: number;
  onPick?: (id: string) => void;
  label: string;
};

/** Scatter plot with every dot named. Labels that would collide are left to the tooltip. */
export function Scatter({ dots, xLabel, yLabel, format, height = 420, onPick, label }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<string | null>(null);
  const left = 52;
  const bottom = 44;
  const xs = dots.map((d) => d.x);
  const ys = dots.map((d) => d.y);
  const pad = (a: number, b: number) => (b - a) * 0.08 || 0.01;
  const [x0, x1] = [Math.min(...xs) - pad(Math.min(...xs), Math.max(...xs)), Math.max(...xs) + pad(Math.min(...xs), Math.max(...xs)) * 1.6];
  const [y0, y1] = [Math.min(...ys, 0) - pad(Math.min(...ys, 0), Math.max(...ys)), Math.max(...ys) + pad(Math.min(...ys, 0), Math.max(...ys))];
  const px = (v: number) => left + ((v - x0) / (x1 - x0)) * (width - left - 8);
  const py = (v: number) => 10 + (1 - (v - y0) / (y1 - y0)) * (height - bottom - 10);

  const taken: [number, number, number, number][] = dots.map((d) => [px(d.x) - 6, py(d.y) - 6, px(d.x) + 6, py(d.y) + 6]);
  const named = new Set<string>();
  for (const d of [...dots].sort((a, b) => Number(b.strong ?? false) - Number(a.strong ?? false))) {
    const box: [number, number, number, number] = [px(d.x) + 7, py(d.y) - 7, px(d.x) + 11 + d.id.length * 7.4, py(d.y) + 7];
    if (box[2] > width || taken.some((t) => t[0] < box[2] && t[2] > box[0] && t[1] < box[3] && t[3] > box[1])) continue;
    taken.push(box);
    named.add(d.id);
  }
  const hot = dots.find((d) => d.id === active);

  return (
    <div ref={ref} className="relative" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={label} className="block overflow-visible">
          {ticksFor(y0, y1, 5).map((t) => (
            <g key={t}>
              <line x1={left} x2={width} y1={py(t)} y2={py(t)} stroke={t === 0 ? "rgb(var(--ink) / 0.5)" : "rgb(var(--line))"} />
              <text x={left - 8} y={py(t) + 4} textAnchor="end" className="fill-soft text-[12px] tabular-nums">{format(t)}</text>
            </g>
          ))}
          {ticksFor(x0, x1, 5).map((t) => (
            <text key={t} x={px(t)} y={height - 24} textAnchor="middle" className="fill-soft text-[12px] tabular-nums">{format(t)}</text>
          ))}
          <text x={width} y={height - 6} textAnchor="end" className="fill-ink text-[12.5px] font-medium">{xLabel}</text>
          <text x={left + 6} y={14} className="fill-ink text-[12.5px] font-medium">{yLabel}</text>
          {dots.map((d) => (
            <g
              key={d.id}
              onPointerEnter={() => setActive(d.id)}
              onPointerLeave={() => setActive(null)}
              onClick={() => onPick?.(d.id)}
              className={onPick ? "cursor-pointer" : undefined}
              opacity={active && active !== d.id ? 0.35 : 1}
            >
              <circle cx={px(d.x)} cy={py(d.y)} r="15" fill="transparent" />
              <circle cx={px(d.x)} cy={py(d.y)} r={d.strong ? 6.5 : 4.5} fill={d.color ?? "rgb(var(--c1))"} stroke="rgb(var(--ground))" strokeWidth="2" />
              {named.has(d.id) && (
                <text x={px(d.x) + 9} y={py(d.y) + 4} className={d.strong ? "fill-ink text-[12.5px] font-semibold" : "fill-soft text-[11.5px]"}>{d.id}</text>
              )}
            </g>
          ))}
        </svg>
      )}
      {hot && (
        <div
          className="pointer-events-none absolute z-10 rounded border border-ink/20 bg-ground px-3 py-2 text-sm shadow-[0_8px_24px_-12px_rgb(var(--ink)/0.4)]"
          style={{ top: Math.max(py(hot.y) - 64, 0), ...(px(hot.x) > width / 2 ? { right: width - px(hot.x) + 14 } : { left: px(hot.x) + 14 }) }}
        >
          <div className="font-semibold">{hot.id}</div>
          <div className="whitespace-nowrap text-soft tabular-nums">{hot.detail}</div>
        </div>
      )}
    </div>
  );
}
