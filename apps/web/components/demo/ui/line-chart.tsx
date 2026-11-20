"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

export type ChartSeries = {
  id: string;
  label: string;
  values: readonly number[];
  tone: "ink" | "grey";
  /** Fill under the line. One series at most. */
  area?: boolean;
};

export type ChartAnnotation = { index: number; label: string; tone?: "ink" | "grey" };

type LineChartProps = {
  series: readonly ChartSeries[];
  labels: readonly string[];
  format: (value: number) => string;
  /** Axis label formatter; defaults to `format`. */
  formatTick?: (value: number) => string;
  min?: number;
  max?: number;
  ticks?: readonly number[];
  annotations?: readonly ChartAnnotation[];
  ariaLabel: string;
  className?: string;
};

function niceStep(span: number) {
  const raw = span / 3;
  const power = 10 ** Math.floor(Math.log10(raw || 1));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
  return step;
}

/**
 * Lines in an SVG that stretches to its box (strokes stay 1.5px), with HTML for every piece of
 * text so it stays crisp. Hover or arrow keys move a crosshair; the tooltip reads every series.
 */
export function LineChart({ series, labels, format, formatTick, min, max, ticks, annotations = [], ariaLabel, className }: LineChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const n = labels.length;

  const values = series.flatMap((s) => s.values);
  const lo = min ?? Math.min(0, ...values);
  const rawHi = Math.max(...values);
  const step = niceStep(rawHi - lo);
  const hi = max ?? Math.ceil(rawHi / step) * step;
  const yTicks = ticks ?? Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);

  const x = (i: number) => (n <= 1 ? 50 : (i / (n - 1)) * 100);
  const y = (v: number) => 100 - ((v - lo) / (hi - lo || 1)) * 100;
  const path = (vals: readonly number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(3)},${y(v).toFixed(3)}`).join("");

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = plot.current?.getBoundingClientRect();
    if (!rect) return;
    const i = Math.round(((event.clientX - rect.left) / rect.width) * (n - 1));
    setActive(Math.max(0, Math.min(n - 1, i)));
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    setActive((current) => {
      const from = current ?? (event.key === "ArrowLeft" ? n : -1);
      return Math.max(0, Math.min(n - 1, from + (event.key === "ArrowLeft" ? -1 : 1)));
    });
  };

  // Every label for a short range; otherwise five, evenly spaced and always including both ends.
  const axisCount = n <= 10 ? n : 5;
  const axis = Array.from({ length: axisCount }, (_, k) => Math.round((k / (axisCount - 1 || 1)) * (n - 1)));
  const tipLeft = active !== null && x(active) > 62;

  return (
    <div className={cn("flex h-full min-h-0 flex-col gap-2", className)}>
      <div
        ref={plot}
        role="img"
        aria-label={ariaLabel}
        tabIndex={0}
        onPointerMove={onMove}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
        className="relative min-h-32 flex-1 touch-pan-y rounded-[4px] outline-offset-4"
      >
        {yTicks.map((tick) => (
          <div key={tick} aria-hidden className="absolute inset-x-0 border-t border-dashed border-hairline" style={{ top: `${y(tick)}%` }}>
            {tick !== lo ? (
              <span className="absolute right-0 -translate-y-full pb-0.5 font-mono text-[10px] text-fg-muted tabular-nums">{(formatTick ?? format)(tick)}</span>
            ) : null}
          </div>
        ))}

        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="demo-chart-lines absolute inset-0 h-full w-full overflow-visible">
          {series.map((s) =>
            s.area ? <path key={`${s.id}-area`} d={`${path(s.values)}L100,100L0,100Z`} className="fill-fg/[0.045]" /> : null,
          )}
          {series.map((s) => (
            <path
              key={s.id}
              d={path(s.values)}
              fill="none"
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              className={s.tone === "ink" ? "stroke-fg" : "stroke-data-grey"}
            />
          ))}
        </svg>

        {annotations
          .filter((a) => a.index >= 0 && a.index < n)
          .map((a) => (
            <div
              key={`${a.index}-${a.label}`}
              aria-hidden
              className={cn("pointer-events-none absolute inset-y-0 border-l", a.tone === "ink" ? "border-fg/45" : "border-dashed border-fg/25")}
              style={{ left: `${x(a.index)}%` }}
            >
              <span
                className={cn(
                  "absolute top-0 font-mono text-[10px] whitespace-nowrap",
                  x(a.index) > 80 ? "right-1.5" : "left-1.5",
                  a.tone === "ink" ? "text-fg" : "text-fg-secondary",
                )}
              >
                {a.label}
              </span>
            </div>
          ))}

        {active !== null ? (
          <>
            <div aria-hidden className="pointer-events-none absolute inset-y-0 border-l border-fg/30" style={{ left: `${x(active)}%` }} />
            {series.map((s) => {
              const v = s.values[active];
              if (v === undefined) return null;
              return (
                <span
                  key={s.id}
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-raised",
                    s.tone === "ink" ? "bg-fg" : "bg-data-grey",
                  )}
                  style={{ left: `${x(active)}%`, top: `${y(v)}%` }}
                />
              );
            })}
            <div
              role="status"
              className={cn(
                "pointer-events-none absolute top-5 z-10 flex min-w-36 flex-col gap-1.5 rounded-control border border-hairline bg-raised px-3 py-2.5 shadow-soft",
                tipLeft ? "-translate-x-[calc(100%+10px)]" : "translate-x-2.5",
              )}
              style={{ left: `${x(active)}%` }}
            >
              <span className="font-mono text-[11px] text-fg-muted">{labels[active]}</span>
              {[...series].reverse().map((s) => (
                <span key={s.id} className="flex items-center justify-between gap-4 text-[12px]">
                  <span className="flex items-center gap-1.5 text-fg-secondary">
                    <span aria-hidden className={cn("h-0.5 w-2.5 rounded-full", s.tone === "ink" ? "bg-fg" : "bg-data-grey")} />
                    {s.label}
                  </span>
                  <span className="font-mono text-fg tabular-nums">{format(s.values[active] ?? 0)}</span>
                </span>
              ))}
            </div>
          </>
        ) : null}
      </div>

      <div aria-hidden className="relative h-3.5 font-mono text-[10px] text-fg-muted">
        {axis.map((i, k) => (
          <span
            key={i}
            className={cn("absolute top-0 whitespace-nowrap", k === 0 ? "left-0" : k === axis.length - 1 ? "right-0" : "-translate-x-1/2")}
            style={k === 0 || k === axis.length - 1 ? undefined : { left: `${x(i)}%` }}
          >
            {labels[i]}
          </span>
        ))}
      </div>
    </div>
  );
}
