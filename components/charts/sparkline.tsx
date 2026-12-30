import { lineThrough } from "@/lib/curve";

/** A small unlabelled trend line. Give the number beside it in text. */
export function Sparkline({ values, width = 96, height = 28, color }: { values: number[]; width?: number; height?: number; color: string }) {
  if (values.length < 2) return null;
  const low = Math.min(...values);
  const span = Math.max(...values) - low || 1;
  const d = lineThrough(values.map((v, i) => [(i / (values.length - 1)) * width, 2 + (height - 4) * (1 - (v - low) / span)]));
  return (
    <svg width={width} height={height} aria-hidden className="block">
      <path d={d} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
