import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Controls on the left, what they do on the right. */
export function Bench({ controls, children }: { controls: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-x-14 gap-y-10 xl:grid-cols-[300px_minmax(0,1fr)]">
      <div className="space-y-5 xl:sticky xl:top-24 xl:self-start">{controls}</div>
      <div className="min-w-0 space-y-12">{children}</div>
    </div>
  );
}

export function Answer({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) {
  return (
    <div>
      <div className="text-[15px] text-soft">{label}</div>
      <div className="mt-1.5 text-[clamp(2.3rem,5vw,3.8rem)] font-semibold leading-none tracking-[-0.055em] tabular-nums">{value}</div>
      {children && <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-soft [&_strong]:font-medium [&_strong]:text-ink">{children}</p>}
    </div>
  );
}

export function NumberField({ label, value, onChange, prefix, suffix, max = 1e9 }: { label: string; value: number; onChange: (v: number) => void; prefix?: string; suffix?: string; max?: number }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <span className="relative block">
        {prefix && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft">{prefix}</span>}
        <input inputMode="numeric" value={value ? value.toLocaleString("en-IN") : ""} placeholder="0" onChange={(e) => onChange(Math.min(Number(e.target.value.replace(/\D/g, "")), max))} className={cn("field tabular-nums", prefix && "pl-8", suffix && "pr-20")} />
        {suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-soft">{suffix}</span>}
      </span>
    </label>
  );
}

/** A grid of results for two inputs, shaded from low to high. */
export function Grid({ corner, columns, rows, format, here, shade }: {
  corner: string; columns: string[]; rows: { name: string; values: number[] }[]; format: (v: number) => string; here?: [number, number]; shade: (v: number) => number;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0.5 text-center text-[15px] tabular-nums">
        <thead><tr className="text-sm text-soft"><th className="pb-1.5 pr-3 text-left font-medium">{corner}</th>{columns.map((c) => <th key={c} className="pb-1.5 font-medium">{c}</th>)}</tr></thead>
        <tbody>{rows.map((row, r) => (
          <tr key={row.name}>
            <th scope="row" className="pr-3 text-left text-sm font-medium text-soft">{row.name}</th>
            {row.values.map((v, c) => {
              const k = Math.min(Math.max(shade(v), 0), 1);
              return <td key={c} className="h-11 min-w-[68px] px-1" style={{ background: `rgb(var(--c1) / ${0.05 + k * 0.8})`, color: k > 0.58 ? "rgb(var(--ground))" : undefined, outline: here?.[0] === r && here[1] === c ? "2px solid rgb(var(--ink))" : undefined, outlineOffset: -2 }}>{format(v)}</td>;
            })}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
