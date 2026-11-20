"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { X } from "lucide-react";
import { landing } from "@/content/landing";
import { storyVars } from "@/lib/motion";
import { useStoryState } from "@/lib/use-story-state";
import { FigureCaption } from "./figure-caption";

const { visual } = landing.how.chapters.lab;
const { agents, tasks, results } = visual;
const topShare = Math.max(...visual.clusters.map((cluster) => cluster.pct));

// Cells fill in a left-to-right sweep, one task column after another.
const cellDelay = (agent: number, task: number) => task * 0.06 + agent * 0.02;
const SWEEP_END = cellDelay(agents.length - 1, tasks.length - 1) + 0.2;

function Matrix() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid items-center gap-1" style={{ gridTemplateColumns: `minmax(92px, auto) repeat(${tasks.length}, minmax(0, 1fr))` }}>
        <span />
        {tasks.map((task, t) => (
          <span key={task} className="truncate pb-1 text-center font-mono text-[10px] text-fg-muted">
            <span className="sm:hidden">{t + 1}</span>
            <span className="hidden sm:inline">{task}</span>
          </span>
        ))}
        {agents.map((agent, a) => (
          <div key={agent} className="contents">
            <span className="truncate pr-3 font-mono text-[12px] text-fg-body">{agent}</span>
            {tasks.map((task, t) => {
              const pass = results[a]?.[t] ?? true;
              return (
                <span key={task} className="relative h-7 rounded-[4px] bg-sunken">
                  <span
                    data-story="fade"
                    style={storyVars(cellDelay(a, t), { dur: 0.18 })}
                    className={cn("absolute inset-0 grid place-items-center rounded-[4px]", pass ? "bg-fg/14" : "bg-mark")}
                  >
                    {pass ? null : <X aria-hidden strokeWidth={2.25} className="size-3 text-ink" />}
                  </span>
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] text-fg-secondary">
        <span className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-4 rounded-[3px] bg-fg/14" />
          {visual.legend.pass}
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden className="h-3 w-4 rounded-[3px] bg-mark" />
          {visual.legend.fail}
        </span>
        <span className="text-fg-muted sm:hidden">{tasks.map((task, t) => `${t + 1} ${task}`).join(" · ")}</span>
      </div>
    </div>
  );
}

function Clusters() {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[12px] text-fg-secondary">{visual.clustersTitle}</p>
      <ol className="grid gap-x-6 md:grid-cols-3">
        {visual.clusters.map((cluster, i) => (
          <li
            key={cluster.label}
            data-story="rise"
            style={storyVars(SWEEP_END + i * 0.12, { dur: 0.4 })}
            className="flex flex-col gap-2 border-t border-hairline py-3"
          >
            <div className="flex items-baseline justify-between gap-4">
              <span className={cn("text-[14px]", i === 0 ? "font-medium text-fg" : "text-fg-body")}>{cluster.label}</span>
              <span className="font-mono text-[13px] text-fg tabular-nums">{cluster.pct}%</span>
            </div>
            <span aria-hidden className="h-1 rounded-full bg-sunken">
              <span className={cn("block h-full rounded-full", i === 0 ? "bg-mark" : "bg-fg/30")} style={{ width: `${(cluster.pct / topShare) * 100}%` }} />
            </span>
            <span className="font-mono text-[11px] text-fg-muted">→ {cluster.cause}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** One nightly lab run: who passed what, how it was graded, and what the failures have in common. */
export function LabRun() {
  const [ref, state] = useStoryState<HTMLDivElement>(0.3);
  return (
    <figure ref={ref} data-visual={state} aria-label={visual.ariaLabel} className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-panel border border-hairline bg-raised">
        <div className="flex h-11 items-center justify-between gap-4 border-b border-hairline px-4 sm:px-5">
          <p className="text-[13px] font-medium text-fg">{visual.title}</p>
          <p className="truncate font-mono text-[11px] text-fg-muted">{visual.run}</p>
        </div>
        <div className="p-4 sm:p-5">
          <Matrix />
        </div>
        <dl className="grid grid-cols-2 border-t border-hairline sm:grid-cols-4">
          {visual.grades.map((grade, i) => (
            <div key={grade.label} className={cn("flex flex-col gap-1 px-4 py-3 sm:px-5", i > 0 && "sm:border-l sm:border-hairline", i % 2 === 1 && "border-l border-hairline", i >= 2 && "border-t border-hairline sm:border-t-0")}>
              <dt className="text-[11px] text-fg-muted">{grade.label}</dt>
              <dd className="font-mono text-[15px] text-fg tabular-nums">{grade.value}</dd>
            </div>
          ))}
        </dl>
        <div className="border-t border-hairline p-4 sm:p-5">
          <Clusters />
        </div>
      </div>
      <FigureCaption demoHref={visual.demoHref} />
    </figure>
  );
}
