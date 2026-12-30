"use client";

import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useWidth } from "@/hooks/use-width";
import { lineThrough, ticksFor, type Point } from "@/lib/curve";
import { cn } from "@/lib/utils";

export type Series = {
  name: string;
  /** Any CSS colour, usually `rgb(var(--c1))`. */
  color: string;
  values: (number | null)[];
  fill?: boolean;
  dashed?: boolean;
  width?: number;
  /** Leave this series out of the label at the end of the line. */
  quiet?: boolean;
};

export type Band = { name: string; color: string; low: number[]; high: number[]; opacity: number };
export type Marker = { at: number; value: number; color: string; label: string };
export type Reference = { value: number; label: string; color?: string };

type Props = {
  x: number[];
  series: Series[];
  bands?: Band[];
  markers?: Marker[];
  references?: Reference[];
  height?: number;
  formatX: (x: number) => string;
  /** Longer form for the tooltip. */
  formatXFull?: (x: number) => string;
  formatY: (y: number) => string;
  /** Shorter form for the axis. */
  formatTick?: (y: number) => string;
  /** Values the vertical axis must include. */
  include?: number[];
  /** What the chart shows, for people who can't see it. */
  label: string;
  legend?: boolean;
  /** Draws only the first part of the lines, from 0 to 1, with a dot at the end. */
  progress?: number;
  /** A control below the chart, as wide as the plot. */
  children?: ReactNode;
  className?: string;
};

const TOP = 12;
const BOTTOM = 26;

/** Line chart with a crosshair. Move the pointer, or focus it and use the arrow keys. */
export function LineChart({
  x, series, bands = [], markers = [], references = [], height = 300, formatX, formatXFull = formatX, formatY,
  formatTick = formatY, include = [], label, legend = series.length + bands.length > 1, progress = 1, children, className,
}: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const id = useId().replace(/:/g, "");
  const [active, setActive] = useState<number | null>(null);

  const scale = useMemo(() => {
    const all = [
      ...series.flatMap((s) => s.values.filter((v): v is number => v !== null)),
      ...bands.flatMap((b) => [...b.low, ...b.high]),
      ...include,
    ];
    let low = Math.min(...all);
    let high = Math.max(...all);
    if (!(high > low)) {
      low -= Math.abs(low) * 0.01 || 1;
      high += Math.abs(high) * 0.01 || 1;
    }
    const room = (high - low) * 0.06;
    if (!include.includes(low)) low -= room;
    if (!include.includes(high)) high += room;
    const ticks = ticksFor(low, high, height < 200 ? 3 : 5);
    const gutter = Math.max(...ticks.map((t) => formatTick(t).length)) * 7.4 + 12;
    const right = Math.max(width - gutter, 10);
    const first = x[0];
    const span = x[x.length - 1] - first || 1;
    return {
      ticks,
      right,
      px: (value: number) => ((value - first) / span) * right,
      py: (value: number) => TOP + (height - TOP - BOTTOM) * (1 - (value - low) / (high - low)),
    };
  }, [series, bands, include, height, width, x, formatTick]);

  if (!x.length) return <div ref={ref} style={{ height }} />;
  const { ticks, right, px, py } = scale;
  const floor = height - BOTTOM;
  const points = (values: (number | null)[]): Point[] =>
    values.flatMap((v, i) => (v === null || v === undefined ? [] : [[px(x[i]), py(v)] as const]));

  const move = (event: PointerEvent<SVGSVGElement>) => {
    const at = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const goal = x[0] + (at / right) * (x[x.length - 1] - x[0]);
    let low = 0;
    let high = x.length - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (x[middle] < goal) low = middle;
      else high = middle;
    }
    setActive(goal - x[low] < x[high] - goal ? low : high);
  };
  const press = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    setActive((i) => Math.min(Math.max((i ?? x.length) + step * Math.max(1, Math.round(x.length / 60)), 0), x.length - 1));
  };

  const count = Math.max(2, Math.min(6, Math.floor(right / 110)));
  const labels = Array.from({ length: count }, (_, i) => x[Math.round((i * (x.length - 1)) / (count - 1))]);
  const partial = progress < 1;
  const here = active === null || partial ? null : Math.min(active, x.length - 1);
  const tip = progress * (x.length - 1);
  const tipOf = (values: (number | null)[]) => {
    const from = values[Math.floor(tip)];
    const to = values[Math.min(Math.floor(tip) + 1, values.length - 1)];
    return from == null || to == null ? null : from + (to - from) * (tip % 1);
  };
  const tipX = px(x[Math.floor(tip)] + (x[Math.min(Math.floor(tip) + 1, x.length - 1)] - x[Math.floor(tip)]) * (tip % 1));

  return (
    <figure className={cn("relative", className)}>
      {legend && (
        <figcaption className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-soft">
          {series.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-2">
              <svg width="18" height="4" aria-hidden><path d="M0 2H18" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dashed ? "4 3" : undefined} /></svg>
              {s.name}
            </span>
          ))}
          {bands.map((b) => (
            <span key={b.name} className="inline-flex items-center gap-2">
              <span className="h-2.5 w-[18px]" style={{ background: b.color, opacity: b.opacity + 0.1 }} />
              {b.name}
            </span>
          ))}
        </figcaption>
      )}
      <div ref={ref} style={{ height }}>
        {width > 0 && (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={label}
            tabIndex={0}
            className="block touch-pan-y select-none overflow-visible"
            onPointerMove={move}
            onPointerDown={move}
            onPointerLeave={() => setActive(null)}
            onKeyDown={press}
            onBlur={() => setActive(null)}
          >
            {ticks.map((t) => (
              <g key={t}>
                <line x1="0" x2={right} y1={py(t)} y2={py(t)} stroke="rgb(var(--line))" />
                <text x={width} y={py(t) + 4} textAnchor="end" className="fill-soft text-[12px] tabular-nums">{formatTick(t)}</text>
              </g>
            ))}
            {labels.map((value, i) => (
              <text key={i} x={px(value)} y={height - 6} textAnchor={i === 0 ? "start" : i === count - 1 ? "end" : "middle"} className="fill-soft text-[12px]">
                {formatX(value)}
              </text>
            ))}
            {bands.map((b) => (
              <path
                key={b.name}
                d={`${lineThrough(points(b.high))}L${lineThrough([...points(b.low)].reverse()).slice(1)}Z`}
                fill={b.color}
                opacity={b.opacity}
              />
            ))}
            {partial && <clipPath id={`${id}clip`}><rect x="0" y="0" width={Math.max(tipX, 0)} height={height} /></clipPath>}
            <g clipPath={partial ? `url(#${id}clip)` : undefined}>
            {series.map((s, i) => {
              const line = points(s.values);
              if (!line.length) return null;
              return (
                <g key={s.name}>
                  {s.fill && (
                    <>
                      <linearGradient id={`${id}${i}`} x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" stopColor={s.color} stopOpacity="0.2" />
                        <stop offset="1" stopColor={s.color} stopOpacity="0.01" />
                      </linearGradient>
                      <path d={`${lineThrough(line)}V${floor}H${line[0][0]}Z`} fill={`url(#${id}${i})`} />
                    </>
                  )}
                  <path
                    d={lineThrough(line)}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={s.width ?? 1.75}
                    strokeDasharray={s.dashed ? "4 4" : undefined}
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}
            </g>
            {partial && series.map((s) => {
              const v = tipOf(s.values);
              return v === null ? null : (
                <g key={s.name}>
                  <line x1={tipX} x2={tipX} y1={py(v)} y2={floor} stroke={s.color} strokeOpacity="0.35" />
                  <circle cx={tipX} cy={py(v)} r="11" fill={s.color} opacity="0.14" />
                  <circle cx={tipX} cy={py(v)} r="4.5" fill={s.color} stroke="rgb(var(--ground))" strokeWidth="2" />
                </g>
              );
            })}
            {references.map((r) => (
              <g key={r.label}>
                <line x1="0" x2={right} y1={py(r.value)} y2={py(r.value)} stroke={r.color ?? "rgb(var(--ink))"} strokeDasharray="2 4" />
                <text x="0" y={py(r.value) - 6} className="fill-ink text-[12px] font-medium" style={{ paintOrder: "stroke", stroke: "rgb(var(--ground))", strokeWidth: 4, strokeLinejoin: "round" }}>{r.label}</text>
              </g>
            ))}
            {markers.map((m, i) => (
              <circle key={i} cx={px(m.at)} cy={py(m.value)} r="4.5" fill={m.color} stroke="rgb(var(--ground))" strokeWidth="2">
                <title>{m.label}</title>
              </circle>
            ))}
            {here !== null && (
              <g pointerEvents="none">
                <line x1={px(x[here])} x2={px(x[here])} y1={TOP} y2={floor} stroke="rgb(var(--ink))" opacity="0.5" />
                {series.map((s) => {
                  const v = s.values[here];
                  return v === null || v === undefined ? null : (
                    <circle key={s.name} cx={px(x[here])} cy={py(v)} r="4" fill={s.color} stroke="rgb(var(--ground))" strokeWidth="2" />
                  );
                })}
              </g>
            )}
          </svg>
        )}
      </div>
      {children && width > 0 && <div style={{ width: right }}>{children}</div>}
      {here !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 min-w-[150px] rounded border border-ink/20 bg-ground px-3 py-2 text-sm shadow-[0_8px_24px_-12px_rgb(var(--ink)/0.4)]"
          style={px(x[here]) > right / 2 ? { right: width - px(x[here]) + 12 } : { left: px(x[here]) + 12 }}
        >
          <div className="mb-1 text-soft">{formatXFull(x[here])}</div>
          {series.map((s) => {
            const v = s.values[here];
            return v === null || v === undefined ? null : (
              <div key={s.name} className="flex items-center justify-between gap-5">
                <span className="inline-flex items-center gap-2"><span className="h-0.5 w-3" style={{ background: s.color }} />{s.name}</span>
                <span className="font-medium tabular-nums">{formatY(v)}</span>
              </div>
            );
          })}
          {bands.map((b) => (
            <div key={b.name} className="flex items-center justify-between gap-5 text-soft">
              <span>{b.name}</span>
              <span className="tabular-nums">{formatY(b.low[here])} to {formatY(b.high[here])}</span>
            </div>
          ))}
        </div>
      )}
    </figure>
  );
}
