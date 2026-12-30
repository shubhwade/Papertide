"use client";

import { useState } from "react";

/** Correlations between holdings. Every cell shows its number, so colour is never the only cue. */
export function Heatmap({ names, values }: { names: string[]; values: number[][] }) {
  const [active, setActive] = useState<[number, number] | null>(null);
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0.5 text-center text-sm tabular-nums" onPointerLeave={() => setActive(null)}>
          <thead>
            <tr><th className="sr-only">Stock</th>{names.map((n, i) => <th key={n} scope="col" className={`h-9 px-1 text-xs font-medium ${active?.[1] === i ? "text-ink" : "text-soft"}`}>{n}</th>)}</tr>
          </thead>
          <tbody>
            {values.map((row, r) => (
              <tr key={names[r]}>
                <th scope="row" className={`pr-3 text-left text-xs font-medium ${active?.[0] === r ? "text-ink" : "text-soft"}`}>{names[r]}</th>
                {row.map((v, c) => (
                  <td
                    key={c}
                    onPointerEnter={() => setActive([r, c])}
                    className="h-11 min-w-[56px]"
                    style={r === c ? { color: "rgb(var(--soft))" } : { background: `rgb(var(${v < 0 ? "--c2" : "--c1"}) / ${Math.min(0.06 + Math.abs(v) * 1.05, 0.9)})`, color: Math.abs(v) > 0.55 ? "rgb(var(--ground))" : undefined }}
                  >
                    {r === c ? "–" : v.toFixed(2).replace("-", "−")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
