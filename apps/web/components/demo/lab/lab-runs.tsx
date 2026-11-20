"use client";

import { Button } from "@ledgerline/ui/button";
import { cn } from "@ledgerline/ui/lib/cn";
import { Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { labCopy } from "@/content/demo/copy-lab";
import { pct } from "@/lib/demo/format";
import { LAB_EVENTS, RUNS, TRIALS, passesFor, pickRate } from "@/lib/demo/lab";
import { useDemo } from "@/lib/demo/store";
import { formatDateTime, formatDay, formatDuration } from "@/lib/demo/time";
import { LineChart, type ChartAnnotation } from "../ui/line-chart";
import { DemoPage, PageTitle } from "../ui/page";
import { Panel, PanelHeader } from "../ui/panel";
import { useRuns } from "./use-run";

const copy = labCopy;
const nightly = [...RUNS].reverse();
const labels = nightly.map((run) => formatDay(run.startedAt));

export function LabRuns() {
  const runs = useRuns();
  const { startRun } = useDemo();
  const router = useRouter();
  const annotations: ChartAnnotation[] = LAB_EVENTS.map((event) => ({
    index: event.day,
    label: event.kind === "model" ? copy.chart.codex : event.ref === "198" ? copy.chart.merged198 : copy.chart.merged203,
    tone: event.kind === "merged" ? "ink" : "grey",
  }));

  return (
    <DemoPage crumbs={[{ label: copy.title }]}>
      <PageTitle title={copy.title} sub={copy.sub}>
        <Button
          onClick={() => {
            const id = startRun();
            router.push(`/demo/lab/${id}`);
          }}
        >
          <Play aria-hidden strokeWidth={1.5} />
          {copy.runNow}
        </Button>
      </PageTitle>

      <div className="flex flex-col gap-4">
        <Panel aria-labelledby="trend-title">
          <PanelHeader id="trend-title" title={copy.chart.title}>
            <ul className="flex items-center gap-4 font-mono text-[11px] text-fg-secondary">
              <li className="flex items-center gap-1.5">
                <span aria-hidden className="h-0.5 w-3 rounded-full bg-fg" />
                {copy.chart.worked}
              </li>
              <li className="flex items-center gap-1.5">
                <span aria-hidden className="h-0.5 w-3 rounded-full bg-data-grey" />
                {copy.chart.picked}
              </li>
            </ul>
          </PanelHeader>
          <div className="h-64 p-4 sm:p-5">
            <LineChart
              series={[
                { id: "picked", label: copy.chart.picked, values: nightly.map((run) => pickRate(run)), tone: "grey" },
                { id: "worked", label: copy.chart.worked, values: nightly.map((run) => passesFor(run.matrix) / TRIALS), tone: "ink", area: true },
              ]}
              labels={labels}
              format={(v) => pct(v)}
              min={0}
              max={1}
              ticks={[0, 0.25, 0.5, 0.75, 1]}
              annotations={annotations}
              ariaLabel={`${copy.chart.worked} and ${copy.chart.picked} for runs ${nightly[0]?.id} to ${nightly[nightly.length - 1]?.id}.`}
            />
          </div>
        </Panel>

        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-[13px]">
              <thead>
                <tr className="h-9 border-b border-hairline bg-sunken/50 font-mono text-[11px] text-fg-muted">
                  <th scope="col" className="px-4 text-left font-normal sm:px-5">{copy.columns.run}</th>
                  <th scope="col" className="px-3 text-left font-normal">{copy.columns.started}</th>
                  <th scope="col" className="px-3 text-right font-normal">{copy.columns.worked}</th>
                  <th scope="col" className="px-3 text-right font-normal">{copy.columns.picked}</th>
                  <th scope="col" className="px-3 text-right font-normal">{copy.columns.turns}</th>
                  <th scope="col" className="px-3 text-right font-normal">{copy.columns.time}</th>
                  <th scope="col" className="px-3 text-right font-normal">{copy.columns.duration}</th>
                  <th scope="col" className="px-4 text-left font-normal sm:px-5">{copy.columns.ref}</th>
                </tr>
              </thead>
              <tbody>
                {runs.map(({ run, running, progress, manual }, i) => {
                  const worked = passesFor(run.matrix) / TRIALS;
                  const previous = runs[i + 1]?.run;
                  const delta = previous ? Math.round(worked * 100) - Math.round((passesFor(previous.matrix) / TRIALS) * 100) : 0;
                  return (
                    <tr key={run.id} className="group h-11 border-b border-hairline last:border-b-0 hover:bg-sunken/35">
                      <th scope="row" className="px-4 text-left font-normal sm:px-5">
                        <Link href={`/demo/lab/${run.id}`} className="flex items-center gap-2 font-mono text-[12.5px] text-fg group-hover:underline group-hover:decoration-fg/25 group-hover:underline-offset-4">
                          {run.id}
                          {manual ? <span className="rounded-[4px] border border-hairline px-1 py-px font-sans text-[10.5px] text-fg-secondary no-underline">{copy.manual}</span> : null}
                        </Link>
                      </th>
                      <td className="px-3 font-mono text-[12px] text-fg-secondary">{formatDateTime(run.startedAt)}</td>
                      {running ? (
                        <td colSpan={5} className="px-3">
                          <span className="flex items-center gap-3">
                            <span aria-hidden className="h-1 flex-1 overflow-hidden rounded-full bg-sunken">
                              <span className="block h-full origin-left rounded-full bg-fg transition-transform duration-300 ease-linear" style={{ transform: `scaleX(${progress})` }} />
                            </span>
                            <span className="font-mono text-[11.5px] text-fg-secondary tabular-nums">{copy.progress(Math.floor(progress * TRIALS), TRIALS)}</span>
                          </span>
                        </td>
                      ) : (
                        <>
                          <td className="px-3 text-right font-mono text-[12.5px] tabular-nums">
                            <span className="text-fg">{pct(worked)}</span>
                            {delta ? <span className={cn("ml-2 text-[11px]", delta < 0 ? "text-accent" : "text-fg-muted")}>{delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}</span> : null}
                          </td>
                          <td className="px-3 text-right font-mono text-[12.5px] text-fg-body tabular-nums">{pct(pickRate(run))}</td>
                          <td className="px-3 text-right font-mono text-[12.5px] text-fg-body tabular-nums">{run.medianTurns}</td>
                          <td className="px-3 text-right font-mono text-[12.5px] text-fg-body tabular-nums">{copy.run.minutes(run.medianMinutes)}</td>
                          <td className="px-3 text-right font-mono text-[12px] text-fg-muted tabular-nums">{formatDuration(run.finishedAt - run.startedAt)}</td>
                        </>
                      )}
                      <td className="px-4 font-mono text-[12px] text-fg-secondary sm:px-5">{running ? copy.running : run.ref}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </DemoPage>
  );
}
