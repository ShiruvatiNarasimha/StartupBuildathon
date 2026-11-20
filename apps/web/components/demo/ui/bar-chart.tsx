"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { useState } from "react";

type BarChartProps = {
  values: readonly number[];
  labels: readonly string[];
  format: (value: number) => string;
  /** Day indexes to mark with a dashed line and a label. */
  annotations?: readonly { index: number; label: string }[];
  ariaLabel: string;
  className?: string;
};

/** Daily counts as bars, in HTML so the text stays crisp. Hover reads one day. */
export function BarChart({ values, labels, format, annotations = [], ariaLabel, className }: BarChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...values);
  const n = values.length;
  const ends = [0, Math.floor((n - 1) / 2), n - 1];

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div role="img" aria-label={ariaLabel} className="relative flex h-32 items-end gap-[3px]" onPointerLeave={() => setActive(null)}>
        {values.map((value, i) => (
          <span key={i} onPointerEnter={() => setActive(i)} className="relative flex h-full flex-1 items-end">
            <span
              className={cn("w-full rounded-t-[2px] transition-colors duration-(--dur-micro)", active === i ? "bg-fg" : "bg-fg/30")}
              style={{ height: `${Math.max(value ? 4 : 1, (value / max) * 100)}%` }}
            />
          </span>
        ))}
        {annotations.map((a) => (
          <span key={a.label} aria-hidden className="pointer-events-none absolute inset-y-0 border-l border-dashed border-fg/30" style={{ left: `${(a.index / n) * 100}%` }}>
            <span className="absolute top-0 left-1.5 font-mono text-[10px] whitespace-nowrap text-fg-secondary">{a.label}</span>
          </span>
        ))}
        {active !== null ? (
          <span
            role="status"
            className={cn(
              "pointer-events-none absolute -top-2 z-10 rounded-[6px] bg-ink px-2 py-1 font-mono text-[11px] whitespace-nowrap text-paper",
              active / n > 0.7 ? "-translate-x-full" : "",
            )}
            style={{ left: `${((active + 0.5) / n) * 100}%` }}
          >
            {labels[active]} · {format(values[active] ?? 0)}
          </span>
        ) : null}
      </div>
      <div aria-hidden className="relative h-3.5 font-mono text-[10px] text-fg-muted">
        {ends.map((i, k) => (
          <span key={i} className={cn("absolute top-0", k === 0 ? "left-0" : k === 2 ? "right-0" : "-translate-x-1/2")} style={k === 1 ? { left: `${((i + 0.5) / n) * 100}%` } : undefined}>
            {labels[i]}
          </span>
        ))}
      </div>
    </div>
  );
}
