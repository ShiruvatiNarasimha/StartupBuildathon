"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { m } from "motion/react";
import { useRef } from "react";
import { landing } from "@/content/landing";
import { formatPct } from "@/lib/format";
import { dur, ease } from "@/lib/motion";
import { useInViewOnce, type EntranceStage } from "@/lib/use-in-view-once";
import { AnimatedNumber } from "../motion/animated-number";
import { SourceRef } from "../source-ref";

const { chart } = landing.shift;

// Rows are 44px so the 4px dash pattern of the threshold line joins seamlessly between rows.
const ROW_H = 44;
const GRID = [0, 25, 75, 100];
const ROW_STAGGER = 0.07;

function Track({ start, end, row, stage }: { start: number; end: number; row: number; stage: EntranceStage }) {
  // Every August dot starts at its February value and travels to August; the line grows with it.
  const x = stage === "armed" ? `${start}%` : `${end}%`;
  const motion = stage === "play" ? { duration: dur.story, ease: ease.out, delay: row * ROW_STAGGER } : { duration: 0 };
  return (
    <svg className="block h-11 w-full overflow-visible" aria-hidden>
      {GRID.map((g) => (
        <line key={g} x1={`${g}%`} x2={`${g}%`} y1={0} y2={ROW_H} className="stroke-line" strokeWidth={1} />
      ))}
      <line
        x1={`${chart.threshold.value}%`}
        x2={`${chart.threshold.value}%`}
        y1={0}
        y2={ROW_H}
        className="stroke-ink/45"
        strokeWidth={1}
        strokeDasharray="2 2"
      />
      <m.line
        x1={`${start}%`}
        y1={ROW_H / 2}
        y2={ROW_H / 2}
        initial={false}
        animate={{ x2: x }}
        transition={motion}
        className="stroke-ink/30"
        strokeWidth={1.5}
      />
      {/* February: hollow. August: solid ink. Red stays reserved for problems. */}
      <circle cx={`${start}%`} cy={ROW_H / 2} r={4} className="fill-card stroke-muted" strokeWidth={1.5} />
      <m.circle cy={ROW_H / 2} r={5.5} initial={false} animate={{ cx: x }} transition={motion} className="fill-ink stroke-card" strokeWidth={2} />
    </svg>
  );
}

export function ShiftChart() {
  const plot = useRef<HTMLDivElement>(null);
  const stage = useInViewOnce(plot);

  return (
    <figure aria-labelledby="shift-chart-title" className="flex flex-col gap-6">
      <figcaption className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-baseline sm:justify-between">
        <p id="shift-chart-title" className="text-[15px] text-fg">
          <span className="mr-2 font-mono text-[12px] text-fg-muted">{chart.figure}</span>
          {chart.title}
        </p>
        <ul className="flex shrink-0 items-center gap-5 font-mono text-[11px] text-fg-secondary">
          <li className="flex items-center gap-2">
            <span aria-hidden className="size-2 rounded-full border-[1.5px] border-muted bg-card" />
            {chart.legend.start}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden className="size-2.5 rounded-full bg-ink" />
            {chart.legend.end}
          </li>
        </ul>
      </figcaption>

      <div ref={plot} aria-hidden className="grid grid-cols-[minmax(0,1fr)_52px] gap-x-4 md:grid-cols-[188px_minmax(0,1fr)_52px]">
        {/* Threshold label, aligned to the 50% line of the track column. */}
        <div className="hidden md:block" />
        <div className="relative h-6">
          <span
            className="absolute bottom-1 -translate-x-1/2 font-mono text-[10px] whitespace-nowrap text-fg-secondary"
            style={{ left: `${chart.threshold.value}%` }}
          >
            {chart.threshold.label}
          </span>
        </div>
        <div />

        {chart.rows.map((row, i) => (
          <div key={row.industry} className="contents">
            <p className="col-span-2 pt-2 text-[13px] text-fg-body md:col-span-1 md:flex md:h-11 md:items-center md:pt-0">{row.industry}</p>
            <Track start={row.start} end={row.end} row={i} stage={stage} />
            <p
              className={cn(
                "flex h-11 items-center justify-end font-mono text-[13px] tabular-nums",
                row.end > chart.threshold.value ? "font-medium text-fg" : "text-fg-secondary",
              )}
            >
              <AnimatedNumber
                value={row.end}
                from={row.start}
                decimals={Number.isInteger(row.end) ? 0 : 1}
                suffix="%"
                mode={stage === "armed" ? "off" : "on"}
                delay={i * ROW_STAGGER}
              />
            </p>
          </div>
        ))}

        {/* Axis */}
        <div className="hidden md:block" />
        <div className="relative h-6 border-t border-line-strong">
          {chart.ticks.map((tick) => (
            <span
              key={tick}
              className="absolute top-1.5 font-mono text-[10px] text-fg-muted tabular-nums"
              style={{
                left: `${tick}%`,
                transform: tick === 0 ? "none" : tick === 100 ? "translateX(-100%)" : "translateX(-50%)",
              }}
            >
              {tick}%
            </span>
          ))}
        </div>
        <div />
      </div>

      {/* Tables ignore sr-only sizing, so a wrapper does the hiding. */}
      <div className="sr-only">
        <table>
          <caption>{chart.table.caption}</caption>
          <thead>
            <tr>
              <th scope="col">{chart.table.industry}</th>
              <th scope="col">{chart.table.start}</th>
              <th scope="col">{chart.table.end}</th>
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((row) => (
              <tr key={row.industry}>
                <th scope="row">{row.industry}</th>
                <td>{formatPct(row.start)}</td>
                <td>{formatPct(row.end)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="type-label leading-5 text-fg-muted">
        {chart.sourceLine}
        <SourceRef id={chart.source} />
      </p>
    </figure>
  );
}
