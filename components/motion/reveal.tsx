"use client";

import type { CSSProperties, ReactNode } from "react";
import { useSeen } from "@/hooks/use-seen";
import { flush } from "@/lib/type";
import { cn } from "@/lib/utils";

/** A heading whose lines rise one after the other. */
export function RisingHeading({ lines, className }: { lines: string[]; className?: string }) {
  const [ref, state] = useSeen<HTMLHeadingElement>();
  return (
    <h2 ref={ref} data-motion={state} className={className}>
      {lines.map((line, i) => (
        <span key={i} className="rise" style={{ "--i": i } as CSSProperties}><span style={flush(line)}>{line}{i < lines.length - 1 && " "}</span></span>
      ))}
    </h2>
  );
}

/** Its content fades up, and any `.rule` inside draws from left to right. */
export function Reveal({ children, className, order = 0 }: { children: ReactNode; className?: string; order?: number }) {
  const [ref, state] = useSeen<HTMLDivElement>(0.15);
  return (
    <div ref={ref} data-motion={state} className={cn("reveal", className)} style={{ "--i": order } as CSSProperties}>{children}</div>
  );
}
