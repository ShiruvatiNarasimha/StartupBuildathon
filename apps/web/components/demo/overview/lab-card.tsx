"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { demoCopy } from "@/content/demo/copy";
import { LAB_AGENTS, LAB_TASKS, NEXT_NIGHTLY, OPEN_PROMPTS_PER_AGENT, TRIALS, TRIALS_PER_CELL, passesFor, pickRate, vendorShare } from "@/lib/demo/lab";
import { pct } from "@/lib/demo/format";
import { useDemo } from "@/lib/demo/store";
import { HOUR, MINUTE, formatDateTime } from "@/lib/demo/time";
import { Panel, PanelHeader } from "../ui/panel";

const { overview, common } = demoCopy;

function useDemoClock(interval = 30_000) {
  const { now } = useDemo();
  const [clock, setClock] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setClock(now());
    update();
    const timer = window.setInterval(update, interval);
    return () => window.clearInterval(timer);
  }, [now, interval]);
  return clock;
}

/** The second engine at a glance: last night's run, as numbers and as the grid. */
export function LabCard() {
  const { latestRun, state } = useDemo();
  const clock = useDemoClock();
  const running = state.runs.find((run) => !run.done);
  const passed = passesFor(latestRun.matrix);
  const picks = vendorShare(latestRun.picks).Postbox;
  const until = Math.max(0, NEXT_NIGHTLY - (clock ?? NEXT_NIGHTLY - 12 * HOUR));
  const countdown = `${Math.floor(until / HOUR)} h ${Math.floor((until % HOUR) / MINUTE)} min`;

  return (
    <Panel aria-labelledby="lab-card-title" className="flex flex-col">
      <PanelHeader id="lab-card-title" title={overview.lab.title} sub={`Run ${latestRun.id}`} />
      <div className="flex flex-1 flex-col gap-5 p-4 sm:p-5">
        <dl className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <dt className="text-[12px] text-fg-secondary">{overview.lab.worked}</dt>
            <dd className="font-display text-[26px] leading-none font-semibold tracking-[-0.02em] text-fg tabular-nums font-stretch-92%">{pct(passed / TRIALS)}</dd>
            <dd className="font-mono text-[11px] text-fg-muted">
              {passed} {common.of} {TRIALS}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-[12px] text-fg-secondary">{overview.lab.picked}</dt>
            <dd className="font-display text-[26px] leading-none font-semibold tracking-[-0.02em] text-fg tabular-nums font-stretch-92%">{pct(pickRate(latestRun))}</dd>
            <dd className="font-mono text-[11px] text-fg-muted">
              {picks} {common.of} {LAB_AGENTS.length * OPEN_PROMPTS_PER_AGENT}
            </dd>
          </div>
        </dl>

        {/* The grid in miniature: red where an agent failed a task in most trials. */}
        <div aria-hidden className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${LAB_TASKS.length}, minmax(0, 1fr))` }}>
          {LAB_AGENTS.map((agent) =>
            LAB_TASKS.map((task) => {
              const failures = latestRun.matrix[agent][task].length;
              const passes = TRIALS_PER_CELL - failures;
              return (
                <span
                  key={`${agent}-${task}`}
                  className={cn("h-3.5 rounded-[2px]", passes <= 2 ? "bg-mark" : passes < TRIALS_PER_CELL ? "bg-fg/20" : "bg-fg/10")}
                />
              );
            }),
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-hairline pt-3 text-[12px]">
          <span className={cn("text-fg-secondary", running && "text-fg")}>
            {running ? overview.lab.running(running.id) : clock === null ? formatDateTime(latestRun.startedAt) : overview.lab.next(countdown)}
          </span>
          <Link
            href={`/demo/lab/${running?.id ?? latestRun.id}`}
            className="group inline-flex items-center gap-1 font-medium text-fg"
          >
            {overview.lab.open}
            <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 transition-transform duration-(--dur-micro) group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </Panel>
  );
}
