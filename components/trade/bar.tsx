import { cn } from "@/lib/utils";

/** A thin bar from 0 to 1, or either side of a centre line when values can be negative. */
export function Bar({ value, color = "rgb(var(--c1))", centred = false, className }: { value: number; color?: string; centred?: boolean; className?: string }) {
  const size = Math.min(Math.abs(value), 1) * (centred ? 50 : 100);
  return (
    <span aria-hidden className={cn("relative block h-2 w-full bg-ink/[0.07]", className)}>
      <span className="absolute inset-y-0" style={{ background: color, width: `${size}%`, left: centred ? `${value < 0 ? 50 - size : 50}%` : 0 }} />
      {centred && <span className="absolute -inset-y-0.5 left-1/2 w-px bg-ink/50" />}
    </span>
  );
}
