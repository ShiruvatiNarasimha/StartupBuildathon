"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { landing, type TraceStep } from "@/content/landing";
import { Inline, plain } from "@/lib/inline";
import { storyVars } from "@/lib/motion";
import { useStoryState } from "@/lib/use-story-state";

const { dashboard, trace } = landing.problem;

const seconds = (t: string) => {
  const [m = 0, s = 0] = t.split(":").map(Number);
  return m * 60 + s;
};
const TOTAL = seconds(trace.steps[trace.steps.length - 1]?.t ?? "1:00");
const ROW_GAP = 0.24;

const BAR: Record<TraceStep["kind"], string> = {
  ok: "bg-fg",
  error: "bg-mark",
  lost: "bg-mark",
  end: "bg-fg-muted",
};

/** The click-based view of the same session: one signup and a row of zeros. */
function DashboardPanel() {
  return (
    <div className="flex h-full flex-col rounded-panel border border-hairline bg-raised">
      <div className="flex h-11 items-center justify-between border-b border-hairline px-5">
        <p className="text-[13px] font-medium text-fg">{dashboard.tool}</p>
        <p className="font-mono text-[11px] text-fg-muted">{dashboard.session}</p>
      </div>
      <div className="flex flex-1 flex-col gap-6 p-5">
        <p className="font-display text-[34px] leading-none font-semibold tracking-[-0.02em] text-fg font-stretch-92%">
          {dashboard.value}
        </p>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-hairline bg-hairline">
          {dashboard.metrics.map((metric) => (
            <div key={metric.label} className="flex flex-col gap-1 bg-raised px-3.5 py-3">
              <dt className="text-[12px] text-fg-secondary">{metric.label}</dt>
              <dd className="font-mono text-[15px] text-fg tabular-nums">{metric.value}</dd>
            </div>
          ))}
        </dl>
        {/* An activity chart with nothing in it: the point of the panel. */}
        <div className="flex flex-1 flex-col gap-3">
          <p className="text-[12px] text-fg-secondary">{dashboard.activity.label}</p>
          <div className="relative min-h-24 flex-1 rounded-card border border-dashed border-hairline-strong">
            <span aria-hidden className="absolute inset-x-4 bottom-5 h-px bg-fg-muted" />
            <span className="absolute inset-0 grid place-items-center font-mono text-[12px] text-fg-muted">{dashboard.activity.empty}</span>
          </div>
        </div>
        <p className="flex items-center justify-between text-[13px]">
          <span className="text-fg-secondary">{dashboard.statusLabel}</span>
          <span className="flex items-center gap-2 font-medium text-fg">
            <span aria-hidden className="size-1.5 rounded-full bg-fg-muted" />
            {dashboard.status}
          </span>
        </p>
      </div>
    </div>
  );
}

function TraceRow({ step, index }: { step: TraceStep; index: number }) {
  const start = seconds(step.t);
  const end = seconds(trace.steps[index + 1]?.t ?? step.t);
  const left = (start / TOTAL) * 100;
  const width = Math.max(((end - start) / TOTAL) * 100, 1.2);
  const delay = index * ROW_GAP;
  const alarm = step.kind === "error" || step.kind === "lost";

  return (
    <li
      data-story="rise"
      style={storyVars(delay, { dur: 0.45 })}
      className={cn(
        "grid grid-cols-[44px_minmax(0,1fr)] gap-x-4 border-t border-hairline px-5 py-3 md:grid-cols-[44px_minmax(0,1fr)_minmax(0,0.9fr)] md:items-center",
        step.kind === "lost" && "bg-mark/5",
      )}
    >
      <span className="font-mono text-[12px] leading-5 text-fg-muted tabular-nums">{step.t}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={cn("text-[14px] leading-5", step.kind === "lost" ? "text-accent" : step.kind === "end" ? "text-fg-secondary" : "text-fg")}>
          <Inline text={step.label} />
        </span>
        <span className={cn("truncate font-mono text-[11px] leading-4", alarm ? "text-accent" : "text-fg-muted")}>{step.detail}</span>
      </span>
      {/* Waterfall track: where in the session this step happened, and for how long. */}
      <span aria-hidden className="relative hidden h-2 rounded-full bg-sunken md:block">
        <span
          data-story="grow-x"
          style={{ ...storyVars(delay + 0.1, { dur: 0.5 }), left: `${left}%`, width: `${width}%` }}
          className={cn("absolute inset-y-0 origin-left rounded-full", BAR[step.kind])}
        />
      </span>
    </li>
  );
}

/** One illustrative session, seen two ways. The trace plays once as it scrolls into view. */
export function ProblemStory() {
  const [ref, state] = useStoryState<HTMLDivElement>(0.3);
  const outcomeDelay = trace.steps.length * ROW_GAP + 0.2;

  return (
    <div ref={ref} data-visual={state} className="grid gap-4 lg:grid-cols-12 lg:gap-5">
      <div className="lg:col-span-5">
        <DashboardPanel />
      </div>

      <div className="flex flex-col overflow-hidden rounded-panel border border-hairline bg-raised lg:col-span-7">
        <div className="flex h-11 items-center justify-between gap-4 px-5">
          <p className="text-[13px] font-medium text-fg">{trace.title}</p>
          <p className="font-mono text-[11px] whitespace-nowrap text-fg-muted">
            <span className="text-fg">{trace.agent}</span> · {trace.duration}
          </p>
        </div>
        <ol aria-label={plain(trace.title)}>
          {trace.steps.map((step, i) => (
            <TraceRow key={step.t} step={step} index={i} />
          ))}
        </ol>
        <div
          data-story="fade"
          style={storyVars(outcomeDelay, { dur: 0.5 })}
          className="mt-auto flex flex-col gap-1 border-t border-mark/30 bg-mark/7 px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
        >
          <p className="font-display text-[22px] leading-tight font-semibold tracking-[-0.015em] text-accent font-stretch-92%">
            {trace.outcome.value}
          </p>
          <p className="text-[13px] text-fg-secondary">{trace.outcome.sub}</p>
        </div>
      </div>
    </div>
  );
}
