"use client";

import { Button } from "@ledgerline/ui/button";
import { cn } from "@ledgerline/ui/lib/cn";
import { ArrowRight, Code2, FileText, GitMerge, LoaderCircle, Settings2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { demoCopy } from "@/content/demo/copy";
import { clusterCopy } from "@/content/demo/failures";
import { fixByNumber } from "@/content/demo/fixes";
import { liftFor } from "@/lib/demo/fixes";
import { blockedAccounts, blockedByAgent, blockedByDay, labAgentsAffected, labFailuresByTask } from "@/lib/demo/clusters";
import { int, money, moneyExact, pct } from "@/lib/demo/format";
import { LATEST_RUN, TRIALS, countFailures, switchedVendors } from "@/lib/demo/lab";
import { CLUSTER_BASE, MRR_PER_WORKING_ACCOUNT, mrrAtRisk, stuckBy, type ClusterId } from "@/lib/demo/model";
import { useDemo, useFeed, useFixStatus } from "@/lib/demo/store";
import { dayStart, formatAgo, formatDay } from "@/lib/demo/time";
import { DAY_LABELS } from "@/lib/demo/metrics";
import { Inline } from "@/lib/inline";
import { BarChart } from "../ui/bar-chart";
import { DemoPage, PageTitle } from "../ui/page";
import { Panel, PanelHeader } from "../ui/panel";
import { AgentName, Label, Meter } from "../ui/primitives";

const { cluster: copy, failures, common } = demoCopy;
const SOURCE_ICONS = { code: Code2, docs: FileText, config: Settings2 };
const CODEX_DAY = 21;

function FixPanel({ id }: { id: ClusterId }) {
  const text = clusterCopy[id];
  const fix = useFixStatus(text.fix);
  const pr = fixByNumber.get(text.fix);
  const { draft, fixed } = useDemo();
  const lift = pr ? liftFor({ ...pr, status: fix.status === "merged" ? "open" : pr.status }, fixed) : null;
  const { recoveries } = useFeed();
  const router = useRouter();
  const [stage, setStage] = useState<number | null>(null);

  // Drafting reads as three short steps, then opens the new pull request.
  useEffect(() => {
    if (stage === null) return;
    if (stage >= copy.drafting.length) {
      const number = draft(id);
      if (number) router.push(`/demo/fixes/${number}`);
      return;
    }
    const timer = window.setTimeout(() => setStage(stage + 1), 900);
    return () => window.clearTimeout(timer);
  }, [stage, draft, id, router]);

  const recovered = recoveries.filter((r) => r.cause === id).length;

  return (
    <Panel aria-labelledby="fix-title">
      <PanelHeader id="fix-title" title={copy.fix} />
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        {fix.exists && pr && lift ? (
          <>
            <Link href={`/demo/fixes/${pr.number}`} className="group flex flex-col gap-1.5 rounded-control border border-hairline p-3 transition-colors hover:border-hairline-strong">
              <span className="font-mono text-[11px] text-fg-muted">
                {pr.repo} #{pr.number}
              </span>
              <span className="text-[13.5px] font-medium text-fg">{pr.title}</span>
              <span className="mt-1 flex items-center justify-between font-mono text-[12px]">
                <span className="text-fg-secondary">
                  {lift.before}% → <span className="text-fg">{lift.after}%</span>
                </span>
                <span className="text-fg">+{lift.after - lift.before} pts</span>
              </span>
            </Link>
            {fix.status === "merged" ? (
              <div className="flex flex-col gap-1.5 text-[12.5px] leading-5 text-fg-secondary">
                <p className="flex items-center gap-2 text-fg">
                  <GitMerge aria-hidden strokeWidth={1.5} className="size-3.5" />
                  {copy.fixedNote(pr.number)}
                </p>
                <p>{copy.recovered(recovered)}</p>
              </div>
            ) : (
              <Button asChild>
                <Link href={`/demo/fixes/${pr.number}`}>
                  {copy.openFix(pr.number)}
                  <ArrowRight aria-hidden strokeWidth={1.5} />
                </Link>
              </Button>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              <Label>{copy.suggestion}</Label>
              <p className="text-[13px] leading-5 text-fg-body">{text.suggestion}</p>
            </div>
            <Button onClick={() => setStage(0)} disabled={stage !== null}>
              {stage !== null ? <LoaderCircle aria-hidden strokeWidth={1.5} className="animate-spin motion-reduce:animate-none" /> : null}
              {stage !== null ? copy.drafting[Math.min(stage, copy.drafting.length - 1)] : copy.draft}
            </Button>
          </>
        )}
      </div>
    </Panel>
  );
}

export function ClusterDetail({ id }: { id: ClusterId }) {
  const base = CLUSTER_BASE.find((c) => c.id === id) ?? CLUSTER_BASE[0];
  const text = clusterCopy[id];
  const { markGuide, latestRun, fixed } = useDemo();
  const accounts = blockedAccounts(id);
  const byAgent = blockedByAgent(id);
  const topRate = Math.max(...byAgent.map((a) => a.rate));
  const lab = labFailuresByTask(LATEST_RUN, id);
  const labMax = Math.max(1, ...lab.map((t) => t.failures));
  const switched = switchedVendors(LATEST_RUN);
  const done = fixed.has(id);

  useEffect(() => {
    if (id === "403-on-first-send") markGuide("cause");
  }, [id, markGuide]);

  if (!base) return null;

  return (
    <DemoPage crumbs={[{ label: copy.crumbs, href: "/demo/failures" }, { label: base.label }]}>
      <PageTitle
        meta={
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-fg-muted">
            <span className={cn("inline-flex items-center gap-1.5", done ? "text-fg" : "text-accent")}>
              <span aria-hidden className={cn("size-1.5 rounded-full", done ? "bg-fg" : "bg-mark")} />
              {done ? common.fixed : text.endpoint}
            </span>
            <span>{copy.meta(int(stuckBy(id)), labAgentsAffected(LATEST_RUN, id).length, formatDay(dayStart(text.firstSeenDay)))}</span>
          </p>
        }
        title={base.label}
        sub={<Inline text={text.summary} />}
      />

      <div className="flex flex-col gap-4">
        <Panel>
          <dl className="grid grid-cols-2 lg:grid-cols-4">
            {[
              { label: copy.stats.share, value: `${base.pct}%` },
              { label: copy.stats.accounts, value: int(stuckBy(id)) },
              { label: copy.stats.risk, value: moneyExact(mrrAtRisk(id)), red: !done },
              { label: copy.stats.lab, value: `${countFailures(latestRun.matrix, id)} ${common.of} ${TRIALS}` },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className={cn("flex flex-col gap-1.5 px-4 py-4 sm:px-5", i % 2 === 1 && "border-l border-hairline", i >= 2 && "border-t border-hairline lg:border-t-0", i === 2 && "lg:border-l")}
              >
                <dt className="text-[12px] text-fg-secondary">{stat.label}</dt>
                <dd className={cn("font-display text-[24px] leading-none font-semibold tracking-[-0.02em] tabular-nums font-stretch-92%", stat.red ? "text-accent" : "text-fg")}>
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>

        <div className="grid gap-4 xl:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-4 xl:col-span-8">
            <Panel aria-labelledby="steps-title">
              <PanelHeader id="steps-title" title={copy.steps} sub={copy.stepsSub} />
              <ol className="flex flex-col px-4 py-3 sm:px-5">
                {text.steps.map((step, i) => (
                  <li key={step.label} className="relative grid grid-cols-[20px_minmax(0,1fr)] gap-x-3 pb-4 last:pb-1">
                    {i < text.steps.length - 1 ? <span aria-hidden className="absolute top-4 bottom-0 left-[9.5px] w-px bg-hairline" /> : null}
                    <span
                      aria-hidden
                      className={cn(
                        "relative mt-1 size-2.5 justify-self-center rounded-full border",
                        step.tone === "lost" ? "border-mark bg-mark" : step.tone === "error" ? "border-mark bg-raised" : "border-fg bg-raised",
                      )}
                    />
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className={cn("text-[13.5px]", step.tone === "lost" ? "font-medium text-accent" : "text-fg")}>{step.label}</span>
                      <span className="font-mono text-[11.5px] wrap-break-word text-fg-secondary">{step.detail}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </Panel>

            <Panel aria-labelledby="source-title">
              <PanelHeader id="source-title" title={text.sourcesTitle} />
              <ul className="flex flex-col">
                {text.sources.map((source) => {
                  const Icon = SOURCE_ICONS[source.kind];
                  return (
                    <li key={source.path} className="flex flex-col gap-2 border-b border-hairline px-4 py-3.5 last:border-b-0 sm:px-5">
                      <p className="flex items-center gap-2 font-mono text-[12px] text-fg">
                        <Icon aria-hidden strokeWidth={1.5} className="size-3.5 text-fg-muted" />
                        {source.path}
                        {source.line ? <span className="text-fg-muted">:{source.line}</span> : null}
                      </p>
                      {source.code ? (
                        <pre className="overflow-x-auto rounded-control border border-mark/20 bg-mark/3 px-3 py-2 font-mono text-[12px] text-fg">
                          <span className="mr-3 text-fg-muted select-none">{source.line}</span>
                          {source.code}
                        </pre>
                      ) : null}
                      {source.note ? <p className="text-[12.5px] text-fg-secondary">{source.note}</p> : null}
                    </li>
                  );
                })}
              </ul>
            </Panel>

            <Panel aria-labelledby="prod-title">
              <PanelHeader id="prod-title" title={copy.production} sub={copy.productionSub} />
              <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_240px]">
                <BarChart
                  values={blockedByDay(id)}
                  labels={DAY_LABELS}
                  format={(v) => `${v} accounts`}
                  annotations={id === "403-on-first-send" ? [{ index: CODEX_DAY, label: copy.codexNote }] : []}
                  ariaLabel={`${copy.productionSub}: ${int(stuckBy(id))} accounts in 30 days.`}
                />
                <div className="flex flex-col gap-2.5">
                  <Label>{copy.byAgent}</Label>
                  <ul className="flex flex-col gap-2">
                    {byAgent.map((row) => (
                      <li key={row.agent} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                        <AgentName agent={row.agent} className="text-[12px]" />
                        <span className="font-mono text-[12px] text-fg tabular-nums">
                          {row.accounts} <span className={cn(row.rate === topRate ? "text-accent" : "text-fg-muted")}>· {pct(row.rate)}</span>
                        </span>
                        <Meter value={row.rate} max={topRate} tone={row.rate === topRate ? "red" : "grey"} className="col-span-2" />
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11.5px] leading-4 text-fg-muted">{copy.rateNote}</p>
                </div>
              </div>
            </Panel>

            <Panel aria-labelledby="examples-title">
              <PanelHeader id="examples-title" title={copy.examples}>
                <Link href={`/demo/accounts?cause=${id}`} className="group inline-flex items-center gap-1 text-[12px] font-medium text-fg">
                  {copy.examplesAll(int(accounts.length))}
                  <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </PanelHeader>
              <ul>
                {accounts.slice(0, 5).map((account) => (
                  <li key={account.id}>
                    <Link
                      href={`/demo/accounts/${account.id}`}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-hairline px-4 py-2.5 text-[13px] transition-colors last:border-b-0 hover:bg-sunken/35 sm:grid-cols-[minmax(0,1fr)_120px_100px] sm:px-5"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-fg">{account.name}</span>
                        <span className="font-mono text-[11px] text-fg-muted">{account.id}</span>
                      </span>
                      <AgentName agent={account.agent} className="hidden text-[12px] sm:block" />
                      <span className="text-right font-mono text-[11.5px] text-fg-muted">{formatAgo(account.keyAt ?? account.signedUpAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <div className="flex min-w-0 flex-col gap-4 xl:col-span-4">
            <FixPanel id={id} />

            <Panel aria-labelledby="cost-title">
              <PanelHeader id="cost-title" title={copy.cost} />
              <div className="flex flex-col gap-2 p-4 sm:p-5">
                <p className={cn("font-display text-[28px] leading-none font-semibold tracking-[-0.02em] tabular-nums font-stretch-92%", done ? "text-fg-muted line-through" : "text-accent")}>
                  {moneyExact(mrrAtRisk(id))}
                  <span className="ml-1 font-sans text-[13px] font-normal tracking-normal text-fg-secondary">{failures.perMonth}</span>
                </p>
                <p className="text-[12.5px] leading-5 text-fg-secondary">{copy.costBody(int(stuckBy(id)), money(MRR_PER_WORKING_ACCOUNT))}</p>
              </div>
            </Panel>

            <Panel aria-labelledby="lab-title">
              <PanelHeader id="lab-title" title={copy.lab} sub={copy.labSub(LATEST_RUN.id)} />
              <div className="flex flex-col gap-4 p-4 sm:p-5">
                <ul className="flex flex-col gap-2">
                  {lab
                    .filter((t) => t.failures > 0)
                    .map((t) => (
                      <li key={t.task} className="grid grid-cols-[72px_minmax(0,1fr)_32px] items-center gap-3">
                        <span className="font-mono text-[12px] text-fg-body">{t.task}</span>
                        <Meter value={t.failures} max={labMax} tone="ink" />
                        <span className="text-right font-mono text-[12px] text-fg tabular-nums">{t.failures}</span>
                      </li>
                    ))}
                </ul>
                {id === "403-on-first-send" ? (
                  <p className="border-t border-hairline pt-3 text-[12.5px] leading-5 text-fg-body">{copy.switched(switched.switched, switched.total)}</p>
                ) : null}
                <Link href={`/demo/lab/${LATEST_RUN.id}?cause=${id}`} className="group inline-flex items-center gap-1 text-[12px] font-medium text-fg">
                  {demoCopy.overview.lab.open} {LATEST_RUN.id}
                  <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </DemoPage>
  );
}
