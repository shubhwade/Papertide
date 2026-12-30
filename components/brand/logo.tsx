import { cn } from "@/lib/utils";

/** One line that rises like a wave, curls over and becomes a P. */
export const MARK_PATH = "M11 62V28A22.5 22.5 0 1 1 33.5 50.5C25.5 50.5 21.5 45 21.5 39.5 21.5 33 26 29 31 29 35 29 37.5 31.5 37.5 34.5";

export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
      <path d={MARK_PATH} />
    </svg>
  );
}

export function Logo({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)} style={{ marginLeft: -size / 8 }}>
      <LogoMark size={size} />
      <span className="text-[21px] font-semibold leading-none tracking-[-0.04em]">Papertide</span>
    </span>
  );
}
