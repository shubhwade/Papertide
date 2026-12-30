import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHead({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
      <div className="max-w-2xl">
        <h1 className="text-[2rem] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[2.6rem]">{title}</h1>
        {children && <p className="mt-3 text-[17px] leading-relaxed text-soft">{children}</p>}
      </div>
      {action}
    </header>
  );
}

/** A titled part of a page, set off by a hairline. */
export function Section({ title, note, action, children, className, id }: {
  title: string; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string;
}) {
  return (
    <section id={id} className={cn("min-w-0 border-t border-ink/80 pt-4", className)}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
        <div className="max-w-2xl">
          <h2 className="text-[1.2rem] font-semibold leading-snug tracking-[-0.02em]">{title}</h2>
          {note && <p className="mt-1 text-[15px] leading-relaxed text-soft">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Key figures in a row, divided by hairlines. */
export function Figures({ items, className }: {
  items: { label: string; value: ReactNode; note?: ReactNode; tone?: "gain" | "loss" }[]; className?: string;
}) {
  return (
    <dl className={cn("grid grid-cols-2 gap-x-6 gap-y-6 lg:flex lg:gap-0 lg:divide-x lg:divide-line", className)}>
      {items.map((item) => (
        <div key={item.label} className="min-w-0 lg:flex-1 lg:px-6 lg:first:pl-0 lg:last:pr-0">
          <dt className="text-sm text-soft">{item.label}</dt>
          <dd className={cn("mt-1.5 text-[1.45rem] font-medium leading-none tracking-[-0.03em] tabular-nums sm:text-[1.7rem]", item.tone === "gain" && "text-gain", item.tone === "loss" && "text-loss")}>
            {item.value}
          </dd>
          {item.note && <dd className="mt-2 text-sm leading-snug text-soft">{item.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** One choice out of a few, such as a time range. */
export function Choice<T extends string | number>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; label: string;
}) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar -mx-1 flex max-w-full gap-1 overflow-x-auto px-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-9 shrink-0 rounded px-3 text-sm font-medium transition-colors",
            option.value === value ? "bg-ink text-ground" : "text-soft hover:bg-inset hover:text-ink"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Slider({ label, value, min, max, step, onChange, format, hint }: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (value: number) => void; format: (value: number) => string; hint?: ReactNode;
}) {
  const fill = ((Math.min(Math.max(value, min), max) - min) / (max - min)) * 100;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-4 text-[15px]">
        <span className="text-soft">{label}</span>
        <span className="font-medium tabular-nums">{format(value)}</span>
      </span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        aria-valuetext={format(value)}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ "--fill": `${fill}%` } as React.CSSProperties}
        className="mt-1 text-brand"
      />
      {hint && <span className="block text-sm text-soft">{hint}</span>}
    </label>
  );
}

/** A signed amount in green or red. The sign carries the meaning too. */
export function Signed({ value, format, className }: { value: number; format: (size: number) => string; className?: string }) {
  return (
    <span className={cn("tabular-nums", value > 0 ? "text-gain" : value < 0 ? "text-loss" : "text-soft", className)}>
      {value > 0 ? "+" : value < 0 ? "−" : ""}
      {format(Math.abs(value))}
    </span>
  );
}

export function Loading({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" role="status">
      <span className="sr-only">Loading</span>
      <div className="wait h-10 w-64" />
      <div className="wait h-64" />
      {Array.from({ length: rows }, (_, i) => <div key={i} className="wait h-12" />)}
    </div>
  );
}

export function Problem({ message, retry }: { message?: string; retry?: () => void }) {
  return (
    <div role="alert" className="border-t border-loss pt-5">
      <p className="text-lg font-medium">{message || "Something went wrong."}</p>
      <p className="mt-1 text-soft">Check your connection and try again. Nothing has been lost.</p>
      {retry && <button onClick={retry} className="btn-primary mt-5">Try again</button>}
    </div>
  );
}
