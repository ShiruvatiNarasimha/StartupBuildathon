"use client";

import { Button } from "@ledgerline/ui/button";
import { cn } from "@ledgerline/ui/lib/cn";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ledgerline/ui/tabs";
import { Tooltip } from "@ledgerline/ui/tooltip";
import { Play, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { demoCopy } from "@/content/demo/copy";
import { labCopy } from "@/content/demo/copy-lab";
import { causeShort, taskPrompts, type LabTask } from "@/content/demo/lab";
import { pct, tokensK } from "@/lib/demo/format";
import {
  LAB_AGENTS,
  LAB_TASKS,
  OPEN_PROMPTS_PER_AGENT,
  TRIALS,
  TRIALS_PER_CELL,
  VENDORS,
  countFailures,
  passesFor,
  pickRate,
  transcriptFor,
  trialsFor,
  vendorShare,
  type LabAgent,
  type Run,
} from "@/lib/demo/lab";
import { CLUSTER_IDS, type Cause } from "@/lib/demo/model";
import { useDemo } from "@/lib/demo/store";
import { formatDateTime, formatDuration } from "@/lib/demo/time";
import { DemoPage, PageTitle } from "../ui/page";
import { Panel, PanelHeader } from "../ui/panel";
import { AgentName, Empty, Label, Meter } from "../ui/primitives";
import { trialsDone, useRun } from "./use-run";

const copy = labCopy.run;
const { common } = demoCopy;
const CAUSES: Cause[] = [...CLUSTER_IDS, "other"];

type Selection = { agent: LabAgent; task: LabTask } | null;

/** Run 412 opens on the problem section's story: cursor, sending a welcome email. */
function defaultCell(run: Run): Selection {
  const order: [LabAgent, LabTask][] = [["cursor", "send"], ...LAB_TASKS.flatMap((t) => LAB_AGENTS.map((a) => [a, t] as [LabAgent, LabTask]))];
  const found = order.find(([a, t]) => run.matrix[a][t].length >= 3);
  return found ? { agent: found[0], task: found[1] } : null;
}

function Matrix({
  run,
  progress,
  selected,
  highlight,
  onSelect,
}: {
  run: Run;
  progress: number;
  selected: Selection;
  highlight: Cause | null;
  onSelect: (cell: Selection) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[560px] items-center gap-1" style={{ gridTemplateColumns: `112px repeat(${LAB_TASKS.length}, minmax(0, 1fr))` }}>
        <span />
        {LAB_TASKS.map((task) => (
          <span key={task} className="truncate pb-1 text-center font-mono text-[11px] text-fg-muted">
            {task}
          </span>
        ))}
        {LAB_AGENTS.map((agent) => (
          <div key={agent} className="contents">
            <AgentName agent={agent} className="truncate pr-2 text-[12px] text-fg-body" />
            {LAB_TASKS.map((task) => {
              const done = trialsDone(agent, task, progress);
              const failures = run.matrix[agent][task];
              const finished = done === TRIALS_PER_CELL;
              const passes = TRIALS_PER_CELL - failures.length;
              const isSelected = selected?.agent === agent && selected.task === task;
              const dimmed = highlight && !failures.includes(highlight);
              const label = finished ? `${agent}, ${task}: ${passes} of ${TRIALS_PER_CELL} trials passed` : `${agent}, ${task}: running`;
              return (
                <Tooltip
                  key={task}
                  label={
                    finished
                      ? failures.length
                        ? [...new Set(failures)].map((c) => `${causeShort[c]} ×${failures.filter((f) => f === c).length}`).join(" · ")
                        : copy.legend.all
                      : copy.cell.pending
                  }
                >
                  <button
                    type="button"
                    aria-label={label}
                    aria-pressed={isSelected}
                    onClick={() => onSelect(isSelected ? null : { agent, task })}
                    className={cn(
                      "relative grid h-10 place-items-center rounded-[6px] border font-mono text-[12px] tabular-nums transition-[opacity,box-shadow,border-color] duration-(--dur-micro)",
                      !finished && "border-dashed border-hairline-strong text-fg-muted",
                      finished && passes === TRIALS_PER_CELL && "border-transparent bg-fg/6 text-fg-muted",
                      finished && passes < TRIALS_PER_CELL && passes > 2 && "border-transparent bg-fg/13 text-fg",
                      finished && passes <= 2 && "border-mark/45 bg-mark/12 font-medium text-accent",
                      isSelected && "ring-2 ring-fg ring-offset-1 ring-offset-raised",
                      dimmed && "opacity-35",
                    )}
                  >
                    {finished ? `${passes}/${TRIALS_PER_CELL}` : done > 0 ? <span aria-hidden className="size-1.5 rounded-full bg-fg motion-safe:animate-pulse-dot" /> : null}
                  </button>
                </Tooltip>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function CellDetail({ run, cell, progress, fixed403 }: { run: Run; cell: NonNullable<Selection>; progress: number; fixed403: boolean }) {
  const trials = useMemo(() => trialsFor(run, cell.agent, cell.task, fixed403), [run, cell, fixed403]);
  const preferred = trials.find((t) => t.kind === "403-switch") ?? trials.find((t) => !t.pass) ?? trials[0];
  const [chosen, setChosen] = useState(preferred?.n ?? 1);
  const trial = trials.find((t) => t.n === chosen) ?? trials[0];
  const finished = trialsDone(cell.agent, cell.task, progress) === TRIALS_PER_CELL;
  const passes = trials.filter((t) => t.pass).length;

  if (!finished) return <Empty title={copy.cell.title(cell.agent, cell.task)}>{copy.cell.pending}</Empty>;
  if (!trial) return null;
  const steps = transcriptFor(trial.kind, cell.task);
  const switched = trial.kind === "403-switch";

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-1 border-b border-hairline px-4 py-3.5 sm:px-5">
        <p className="font-mono text-[14px] text-fg">{copy.cell.title(cell.agent, cell.task)}</p>
        <p className={cn("text-[12.5px]", passes <= 2 ? "text-accent" : "text-fg-secondary")}>{copy.cell.passed(passes, TRIALS_PER_CELL)}</p>
      </div>
      <div className="flex flex-col gap-2 border-b border-hairline px-4 py-3.5 sm:px-5">
        <Label>{copy.cell.prompt}</Label>
        <p className="text-[13px] leading-5 text-fg-body">“{taskPrompts[cell.task]}”</p>
      </div>
      <div className="flex flex-col gap-2 border-b border-hairline px-4 py-3.5 sm:px-5">
        <Label>{copy.cell.trials}</Label>
        <ul className="flex flex-col">
          {trials.map((t) => (
            <li key={t.n}>
              <button
                type="button"
                onClick={() => setChosen(t.n)}
                aria-pressed={t.n === trial.n}
                className={cn(
                  "grid w-full grid-cols-[60px_minmax(0,1fr)_auto] items-center gap-2 rounded-[5px] px-2 py-1.5 text-left text-[12px] transition-colors",
                  t.n === trial.n ? "bg-fg/6" : "hover:bg-fg/[0.035]",
                )}
              >
                <span className="font-mono text-fg-secondary">{copy.cell.trial(t.n)}</span>
                <span className={cn("truncate", t.pass ? "text-fg-body" : "text-accent")}>{t.pass ? copy.cell.pass : `${copy.cell.fail} · ${t.cause ? causeShort[t.cause] : ""}`}</span>
                <span className="font-mono text-[11px] text-fg-muted tabular-nums">{copy.cell.turns(t.turns)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2.5 px-4 py-3.5 sm:px-5">
        <div className="flex items-baseline justify-between gap-3">
          <Label>{copy.cell.transcript}</Label>
          <span className="font-mono text-[11px] text-fg-muted">
            {copy.cell.tokens(trial.tokens)} · {formatDuration(trial.seconds * 1000)}
          </span>
        </div>
        <ol className="flex flex-col overflow-hidden rounded-card border border-hairline bg-sunken/40 font-mono text-[11.5px] leading-[1.55]">
          {steps.map((step, i) => (
            <li key={i} className="grid grid-cols-[22px_44px_minmax(0,1fr)] gap-x-2 border-b border-hairline/70 px-3 py-2 last:border-b-0">
              <span className="text-fg-muted tabular-nums">{i + 1}</span>
              <span className={cn(step.kind === "reply" ? "text-fg" : "text-fg-muted")}>{step.kind}</span>
              <span className="min-w-0">
                <span className={cn("block wrap-anywhere", step.kind === "think" ? "font-sans text-[12px] text-fg-secondary italic" : step.kind === "reply" ? "font-sans text-[12.5px] text-fg" : "text-fg")}>
                  {step.text}
                </span>
                {step.out ? <span className={cn("block wrap-anywhere", step.tone === "error" ? "text-accent" : step.tone === "ok" ? "text-fg" : "text-fg-secondary")}>{step.out}</span> : null}
              </span>
            </li>
          ))}
        </ol>
        <dl className="mt-1 grid grid-cols-2 gap-3 border-t border-hairline pt-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-[11.5px] text-fg-muted">{copy.cell.gradeWorked}</dt>
            <dd className={cn("text-[13px]", trial.pass ? "text-fg" : "text-accent")}>{trial.pass ? copy.cell.yes : copy.cell.no}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-[11.5px] text-fg-muted">{copy.cell.gradePicked}</dt>
            <dd className={cn("text-[13px]", switched ? "text-accent" : "text-fg")}>{switched ? copy.cell.switched : copy.cell.yes}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

function Propensity({ run, running }: { run: Run; running: boolean }) {
  const totals = vendorShare(run.picks);
  const all = LAB_AGENTS.length * OPEN_PROMPTS_PER_AGENT;
  const tones: Record<string, string> = { Postbox: "bg-fg", Relaymail: "bg-fg/40", Sendwell: "bg-fg/22", Letterkit: "bg-fg/12" };
  if (running) return <Empty title={copy.tabs.propensity}>{copy.cell.pending}</Empty>;
  return (
    <div className="flex flex-col gap-6 p-4 sm:p-5">
      <div className="flex flex-col gap-3">
        <Label>{copy.picks.share}</Label>
        <ul className="flex flex-col gap-2.5">
          {[...VENDORS].sort((a, b) => totals[b] - totals[a]).map((vendor) => (
            <li key={vendor} className="grid grid-cols-[96px_minmax(0,1fr)_40px] items-center gap-3">
              <span className={cn("text-[13px]", vendor === "Postbox" ? "font-medium text-fg" : "text-fg-body")}>{vendor}</span>
              <Meter value={totals[vendor]} max={Math.max(...Object.values(totals))} tone={vendor === "Postbox" ? "ink" : "grey"} className="h-2" />
              <span className="text-right font-mono text-[12px] text-fg tabular-nums">{pct(totals[vendor] / all)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-3">
        <Label>{copy.picks.title}</Label>
        <ul className="flex flex-col gap-2.5">
          {LAB_AGENTS.map((agent) => (
            <li key={agent} className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-3">
              <AgentName agent={agent} className="text-[12px]" />
              <span className="flex h-5 overflow-hidden rounded-[4px]">
                {VENDORS.map((vendor) => {
                  const n = run.picks[agent][vendor];
                  return n ? (
                    <Tooltip key={vendor} label={`${vendor} · ${n} of ${OPEN_PROMPTS_PER_AGENT}`}>
                      <span tabIndex={0} className={cn("h-full border-r border-raised last:border-r-0", tones[vendor])} style={{ width: `${(n / OPEN_PROMPTS_PER_AGENT) * 100}%` }} />
                    </Tooltip>
                  ) : null;
                })}
              </span>
            </li>
          ))}
        </ul>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-fg-secondary">
          {VENDORS.map((vendor) => (
            <li key={vendor} className="flex items-center gap-1.5">
              <span aria-hidden className={cn("size-2.5 rounded-[2px]", tones[vendor])} />
              {vendor}
            </li>
          ))}
        </ul>
        <p className="text-[12px] text-fg-muted">{copy.picks.fictional}</p>
      </div>
    </div>
  );
}

export function RunDetail({ id }: { id: number }) {
  const view = useRun(id);
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { startRun } = useDemo();
  const initialCause = params.get("cause") as Cause | null;
  const [highlight, setHighlight] = useState<Cause | null>(initialCause && CAUSES.includes(initialCause) ? initialCause : null);
  // `undefined` until the visitor picks a cell: then a finished run shows its most telling one.
  const [chosenCell, setChosenCell] = useState<Selection | undefined>(() => {
    const agent = params.get("agent") as LabAgent | null;
    const task = params.get("task") as LabTask | null;
    if (agent && task && LAB_AGENTS.includes(agent) && LAB_TASKS.includes(task)) return { agent, task };
    return undefined;
  });
  const selected = chosenCell !== undefined ? chosenCell : view && !view.running ? defaultCell(view.run) : null;

  const select = useCallback(
    (cell: Selection) => {
      setChosenCell(cell);
      const next = new URLSearchParams(params.toString());
      if (cell) {
        next.set("agent", cell.agent);
        next.set("task", cell.task);
      } else {
        next.delete("agent");
        next.delete("task");
      }
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [params, pathname, router],
  );

  if (!view) {
    return (
      <DemoPage crumbs={[{ label: copy.crumbs, href: "/demo/lab" }, { label: copy.title(id) }]}>
        <Empty title={copy.notFound.title}>
          <p>{copy.notFound.body}</p>
          <Link href="/demo/lab" className="mt-3 inline-flex font-medium text-fg underline decoration-fg/30 underline-offset-4">
            {copy.notFound.back}
          </Link>
        </Empty>
      </DemoPage>
    );
  }

  const { run, running, progress } = view;
  const doneTrials = Math.floor(progress * TRIALS);
  const passed = passesFor(run.matrix);
  const picked = vendorShare(run.picks).Postbox;
  const fixed403 = !running && run.matrix && countFailures(run.matrix, "403-on-first-send") === 0;

  return (
    <DemoPage crumbs={[{ label: copy.crumbs, href: "/demo/lab" }, { label: copy.title(run.id) }]}>
      <PageTitle
        meta={
          <p className="flex items-center gap-2 font-mono text-[11.5px] text-fg-muted">
            {running ? (
              <>
                <span aria-hidden className="size-1.5 rounded-full bg-fg motion-safe:animate-pulse-dot" />
                <span className="text-fg">{labCopy.running}</span> · {labCopy.progress(doneTrials, TRIALS)}
              </>
            ) : (
              copy.meta(formatDateTime(run.startedAt), formatDuration(run.finishedAt - run.startedAt), run.ref)
            )}
          </p>
        }
        title={copy.title(run.id)}
        sub={running ? copy.runningMeta : undefined}
      >
        <Button
          variant="secondary"
          disabled={running}
          onClick={() => {
            const next = startRun();
            router.push(`/demo/lab/${next}`);
          }}
        >
          <Play aria-hidden strokeWidth={1.5} />
          {copy.again}
        </Button>
      </PageTitle>

      <div className="flex flex-col gap-4">
        <Panel>
          <dl className="grid grid-cols-2 lg:grid-cols-5">
            {[
              { label: copy.summary.worked, value: running ? common.noValue : pct(passed / TRIALS), sub: running ? "" : copy.of(passed, TRIALS) },
              { label: copy.summary.picked, value: running ? common.noValue : pct(pickRate(run)), sub: running ? "" : copy.of(picked, LAB_AGENTS.length * OPEN_PROMPTS_PER_AGENT) },
              { label: copy.summary.turns, value: running ? common.noValue : String(run.medianTurns), sub: "" },
              { label: copy.summary.time, value: running ? common.noValue : copy.minutes(run.medianMinutes), sub: "" },
              { label: copy.summary.tokens, value: running ? common.noValue : tokensK(run.medianTokens), sub: "" },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className={cn("flex flex-col gap-1.5 px-4 py-4 sm:px-5", i % 2 === 1 && "border-l border-hairline lg:border-l", i >= 2 && "border-t border-hairline lg:border-t-0", i > 0 && "lg:border-l")}
              >
                <dt className="text-[12px] text-fg-secondary">{stat.label}</dt>
                <dd className="font-display text-[24px] leading-none font-semibold tracking-[-0.02em] text-fg tabular-nums font-stretch-92%">{stat.value}</dd>
                {stat.sub ? <dd className="font-mono text-[11px] text-fg-muted">{stat.sub}</dd> : null}
              </div>
            ))}
          </dl>
        </Panel>

        <Tabs defaultValue="efficacy" className="gap-4">
          <TabsList>
            <TabsTrigger value="efficacy">{copy.tabs.efficacy}</TabsTrigger>
            <TabsTrigger value="propensity">{copy.tabs.propensity}</TabsTrigger>
          </TabsList>

          <TabsContent value="efficacy">
            <div className="grid gap-4 xl:grid-cols-12">
              <div className="flex min-w-0 flex-col gap-4 xl:col-span-7">
                <Panel aria-labelledby="matrix-title">
                  <PanelHeader id="matrix-title" title={copy.tabs.efficacy} sub={copy.efficacySub} />
                  <div className="flex flex-col gap-4 p-4 sm:p-5">
                    {highlight ? (
                      <p className="flex items-center gap-2 text-[12.5px] text-fg-secondary">
                        {copy.highlight(causeShort[highlight])}
                        <button type="button" onClick={() => setHighlight(null)} className="inline-flex items-center gap-1 rounded-[5px] px-1.5 py-0.5 text-fg hover:bg-fg/5">
                          <X aria-hidden strokeWidth={1.5} className="size-3" />
                          {copy.clearHighlight}
                        </button>
                      </p>
                    ) : null}
                    <Matrix run={run} progress={progress} selected={selected} highlight={highlight} onSelect={select} />
                    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-[11px] text-fg-secondary">
                      <li className="flex items-center gap-1.5">
                        <span aria-hidden className="h-3 w-4 rounded-[3px] bg-fg/6" />
                        {copy.legend.all}
                      </li>
                      <li className="flex items-center gap-1.5">
                        <span aria-hidden className="h-3 w-4 rounded-[3px] bg-fg/13" />
                        {copy.legend.some}
                      </li>
                      <li className="flex items-center gap-1.5">
                        <span aria-hidden className="h-3 w-4 rounded-[3px] border border-mark/45 bg-mark/12" />
                        {copy.legend.few}
                      </li>
                    </ul>
                  </div>
                </Panel>

                {!running ? (
                  <Panel aria-labelledby="causes-title">
                    <PanelHeader id="causes-title" title={copy.causes} sub={copy.of(TRIALS - passed, TRIALS)} />
                    <ul className="flex flex-col p-4 sm:p-5">
                      {CAUSES.map((cause) => {
                        const n = countFailures(run.matrix, cause);
                        const max = Math.max(1, ...CAUSES.map((c) => countFailures(run.matrix, c)));
                        return (
                          <li key={cause}>
                            <button
                              type="button"
                              onClick={() => setHighlight(highlight === cause ? null : cause)}
                              aria-pressed={highlight === cause}
                              className={cn(
                                "grid w-full grid-cols-[160px_minmax(0,1fr)_32px] items-center gap-3 rounded-[5px] px-2 py-1.5 text-left transition-colors",
                                highlight === cause ? "bg-fg/6" : "hover:bg-fg/[0.035]",
                              )}
                            >
                              <span className="truncate text-[12.5px] text-fg-body">{causeShort[cause]}</span>
                              <Meter value={n} max={max} tone={cause === "403-on-first-send" && n > 0 ? "red" : "grey"} />
                              <span className="text-right font-mono text-[12px] text-fg tabular-nums">{n}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </Panel>
                ) : null}
              </div>

              <div className="min-w-0 xl:col-span-5">
                <Panel className="xl:sticky xl:top-16">
                  {selected ? (
                    <CellDetail key={`${run.id}-${selected.agent}-${selected.task}`} run={run} cell={selected} progress={progress} fixed403={Boolean(fixed403)} />
                  ) : (
                    <Empty title={copy.cell.trials}>{copy.cell.empty}</Empty>
                  )}
                </Panel>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="propensity">
            <Panel aria-labelledby="propensity-title">
              <PanelHeader id="propensity-title" title={copy.tabs.propensity} sub={copy.propensitySub} />
              <Propensity run={run} running={running} />
            </Panel>
          </TabsContent>
        </Tabs>
      </div>
    </DemoPage>
  );
}
