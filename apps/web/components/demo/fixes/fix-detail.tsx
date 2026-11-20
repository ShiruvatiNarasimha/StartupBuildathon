"use client";

import { Button } from "@ledgerline/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@ledgerline/ui/dialog";
import { cn } from "@ledgerline/ui/lib/cn";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ledgerline/ui/tabs";
import { ArrowRight, Check, GitMerge, GitPullRequest, GitPullRequestClosed, LoaderCircle, Play, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { demoCopy } from "@/content/demo/copy";
import { clusterCopy } from "@/content/demo/failures";
import { fixByNumber, type FixCopy } from "@/content/demo/fixes";
import { ACCOUNTS_BY_ID } from "@/lib/demo/accounts";
import { liftFor, type Lift } from "@/lib/demo/fixes";
import { LATEST_RUN, PICKS_AFTER_403_FIX, pickRate, vendorShare } from "@/lib/demo/lab";
import { int, moneyExact } from "@/lib/demo/format";
import { CLUSTER_BASE, mrrAtRisk, stuckBy } from "@/lib/demo/model";
import { RERUN_SIM_MS, useDemo, useFeed, useFixStatus } from "@/lib/demo/store";
import { formatAgo, formatClock } from "@/lib/demo/time";
import { Inline } from "@/lib/inline";
import { DemoPage, PageTitle } from "../ui/page";
import { Panel, PanelHeader } from "../ui/panel";
import { AgentName, Empty, Label } from "../ui/primitives";
import { DiffView } from "./diff-view";

const { fix: copy, fixes: listCopy, common } = demoCopy;

/** main vs preview. The preview bar grows from main's width to its own, once, on the compositor. */
function LiftBars({ lift }: { lift: Lift }) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const from = lift.after ? lift.before / lift.after : 1;
  return (
    <div className="flex flex-col gap-3">
      {[
        { label: copy.proof.main, value: lift.before, strong: false },
        { label: copy.proof.preview, value: lift.after, strong: true },
      ].map((bar) => (
        <div key={bar.label} className="grid grid-cols-[64px_minmax(0,1fr)_48px] items-center gap-3">
          <span className="font-mono text-[12px] text-fg-muted">{bar.label}</span>
          <span aria-hidden className="relative h-6 overflow-hidden rounded-[5px] bg-sunken">
            <span
              className={cn("absolute inset-y-0 left-0 origin-left rounded-[5px]", bar.strong ? "bg-fg transition-transform duration-(--dur-story) ease-out motion-reduce:transition-none" : "bg-fg/25")}
              style={{ width: `${bar.value}%`, transform: bar.strong && !grown ? `scaleX(${from})` : undefined }}
            />
          </span>
          <span className="text-right font-mono text-[13px] text-fg tabular-nums">{bar.value}%</span>
        </div>
      ))}
    </div>
  );
}

function Checks({ fix, lift }: { fix: FixCopy; lift: Lift }) {
  const status = useFixStatus(fix.number);
  const { now } = useDemo();
  const [, tick] = useState(0);
  const rerunning = "rerunStartedAt" in status && status.rerunStartedAt;

  useEffect(() => {
    if (!rerunning) return;
    const timer = window.setInterval(() => tick((n) => n + 1), 200);
    return () => window.clearInterval(timer);
  }, [rerunning]);

  const progress = rerunning ? Math.min(99, Math.round(((now() - (rerunning as number)) / RERUN_SIM_MS) * 100)) : 100;
  const checks = [
    { name: copy.checks.lab, detail: copy.checks.labDetail(lift.runs), running: Boolean(rerunning) },
    { name: copy.checks.build, detail: copy.checks.buildDetail(fix.number), running: false },
    { name: copy.checks.test, detail: copy.checks.testDetail, running: false },
  ];
  return (
    <Panel aria-labelledby="checks-title">
      <PanelHeader id="checks-title" title={copy.checks.title} />
      <ul>
        {checks.map((check) => (
          <li key={check.name} className="flex items-center gap-3 border-b border-hairline px-4 py-3 last:border-b-0 sm:px-5">
            <span className={cn("grid size-4.5 shrink-0 place-items-center rounded-full", check.running ? "text-fg" : "bg-fg text-surface")}>
              {check.running ? (
                <LoaderCircle aria-hidden strokeWidth={1.5} className="size-4 animate-spin motion-reduce:animate-none" />
              ) : (
                <Check aria-hidden strokeWidth={2.5} className="size-3" />
              )}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[13px] font-medium text-fg">{check.name}</span>
              <span className="truncate text-[12px] text-fg-secondary">{check.detail}</span>
            </span>
            <span className="font-mono text-[11px] text-fg-secondary">{check.running ? copy.checks.running(progress) : copy.checks.passed}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function SinceMerge({ fix }: { fix: FixCopy }) {
  const { recoveries } = useFeed();
  const { startRun } = useDemo();
  const router = useRouter();
  const mine = fix.cause ? recoveries.filter((r) => r.cause === fix.cause) : [];
  return (
    <Panel aria-labelledby="since-title">
      <PanelHeader id="since-title" title={copy.since.title}>
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-fg-muted">
          <span aria-hidden className="size-1.5 rounded-full bg-fg motion-safe:animate-pulse-dot" />
          {common.live}
        </span>
      </PanelHeader>
      <div className="flex flex-col gap-3 p-4 sm:p-5">
        {mine.length ? (
          <>
            <p className="text-[13.5px] font-medium text-fg">{copy.since.recovered(mine.length)}</p>
            <ul className="flex flex-col">
              {mine.slice(0, 6).map((r) => {
                const account = ACCOUNTS_BY_ID.get(r.account);
                return (
                  <li key={`${r.account}-${r.at}`}>
                    <Link
                      href={`/demo/accounts/${r.account}`}
                      className="group grid grid-cols-[16px_minmax(0,1fr)_auto] items-start gap-x-2.5 border-t border-hairline py-2.5 text-[12.5px]"
                    >
                      <Check aria-hidden strokeWidth={2} className="mt-0.5 size-3.5 text-fg" />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="truncate text-fg group-hover:underline group-hover:decoration-fg/25 group-hover:underline-offset-4">{account?.name ?? r.account}</span>
                        <span className="truncate font-mono text-[11px] text-fg-muted">
                          {account ? <AgentName agent={account.agent} className="text-[11px] text-fg-muted" /> : null} · {copy.since.firstCall}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-fg-secondary tabular-nums">{formatClock(r.at)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="flex items-start gap-2 text-[12.5px] leading-5 text-fg-secondary">
            <LoaderCircle aria-hidden strokeWidth={1.5} className="mt-0.5 size-3.5 shrink-0 animate-spin text-fg-muted motion-reduce:animate-none" />
            {copy.since.waiting}
          </p>
        )}
        <div className="flex flex-col gap-2 border-t border-hairline pt-3">
          <p className="text-[12px] text-fg-secondary">{copy.since.runMain}</p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              const id = startRun();
              router.push(`/demo/lab/${id}`);
            }}
            className="w-fit"
          >
            <Play aria-hidden strokeWidth={1.5} />
            {copy.actions.runMain}
          </Button>
        </div>
      </div>
    </Panel>
  );
}

export function FixDetail({ number }: { number: string }) {
  const fix = fixByNumber.get(number);
  const status = useFixStatus(number);
  const { fixed, merge, rerun, markGuide, now } = useDemo();
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (number === "214") markGuide("proof");
  }, [number, markGuide]);

  if (!fix || !status.exists) {
    return (
      <DemoPage crumbs={[{ label: copy.crumbs, href: "/demo/fixes" }, { label: `#${number}` }]}>
        <Empty title={copy.notFound.title}>
          <p>{copy.notFound.body}</p>
          <Link href="/demo/fixes" className="mt-3 inline-flex font-medium text-fg underline decoration-fg/30 underline-offset-4">
            {copy.notFound.back}
          </Link>
        </Empty>
      </DemoPage>
    );
  }

  const state = status.status;
  const open = state === "open";
  const history = fix.status === "merged" || fix.status === "closed";
  const lift = liftFor({ ...fix, status: history ? fix.status : "open" }, fixed);
  const cluster = fix.cause && fix.cause !== "other" ? CLUSTER_BASE.find((c) => c.id === fix.cause) : undefined;
  const rerunning = "rerunStartedAt" in status && Boolean(status.rerunStartedAt);
  const additions = fix.files.reduce((s, f) => s + f.additions, 0);
  const deletions = fix.files.reduce((s, f) => s + f.deletions, 0);
  const StatusIcon = state === "merged" ? GitMerge : state === "closed" ? GitPullRequestClosed : GitPullRequest;
  const pickBefore = Math.round(pickRate(LATEST_RUN) * 100);
  const pickAfter = vendorShare(PICKS_AFTER_403_FIX).Postbox;

  const sub =
    state === "merged"
      ? copy.mergedInto(formatAgo(status.mergedAt ?? fix.closedAt ?? fix.openedAt, now()))
      : state === "closed"
        ? copy.closedNote(formatAgo(fix.closedAt ?? fix.openedAt, now()))
        : copy.wantsToMerge(fix.branch);

  return (
    <DemoPage crumbs={[{ label: copy.crumbs, href: "/demo/fixes" }, { label: `#${fix.number}` }]}>
      <PageTitle
        meta={
          <p className="flex flex-wrap items-center gap-2 font-mono text-[11.5px] text-fg-muted">
            <span
              className={cn(
                "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 font-sans text-[12px] font-medium",
                state === "merged" ? "bg-fg text-surface" : state === "closed" ? "border border-hairline-strong text-fg-secondary" : "border border-fg text-fg",
              )}
            >
              <StatusIcon aria-hidden strokeWidth={1.5} className="size-3.5" />
              {listCopy.status[state as "open" | "merged" | "closed"]}
            </span>
            {fix.repo} #{fix.number}
          </p>
        }
        title={fix.title}
        sub={<span className="font-mono text-[12px]">{sub}</span>}
      >
        {open ? (
          <>
            <Button variant="secondary" onClick={() => rerun(fix.number)} disabled={rerunning}>
              {rerunning ? <LoaderCircle aria-hidden strokeWidth={1.5} className="animate-spin motion-reduce:animate-none" /> : <RotateCcw aria-hidden strokeWidth={1.5} />}
              {rerunning ? copy.actions.rerunning : copy.actions.rerun}
            </Button>
            <Button onClick={() => setConfirming(true)}>
              <GitMerge aria-hidden strokeWidth={1.5} />
              {copy.actions.merge}
            </Button>
          </>
        ) : null}
      </PageTitle>

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <Tabs defaultValue="proof" className="gap-4">
            <TabsList>
              <TabsTrigger value="proof">{copy.tabs.proof}</TabsTrigger>
              <TabsTrigger value="changes" disabled={!fix.files.length}>
                {copy.tabs.changes}
                {fix.files.length ? <span className="font-mono text-[11px] font-normal text-fg-muted">{copy.files(fix.files.length, additions, deletions)}</span> : null}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="proof" className="flex flex-col gap-4">
              <Panel aria-labelledby="proof-title">
                <PanelHeader id="proof-title" title={copy.proof.title} sub={copy.proof.sub(lift.runs)} />
                <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_200px]">
                  <div className="flex flex-col gap-4">
                    <Label>{copy.proof.lift}</Label>
                    <LiftBars key={`${lift.before}-${lift.after}`} lift={lift} />
                  </div>
                  <div className="flex flex-col justify-center gap-1 border-hairline lg:border-l lg:pl-6">
                    <span className={cn("font-display text-[40px] leading-none font-semibold tracking-[-0.03em] tabular-nums font-stretch-92%", lift.after > lift.before ? "text-fg" : "text-fg-muted")}>
                      {lift.after - lift.before > 0 ? `+${lift.after - lift.before}` : "±0"}
                      <span className="ml-1 font-sans text-[14px] font-normal tracking-normal text-fg-secondary">pts</span>
                    </span>
                    <span className="font-mono text-[11.5px] text-fg-muted">{copy.proof.passed(lift.passed, lift.runs)}</span>
                  </div>
                </div>
                {lift.byAgent.length ? (
                  <div className="border-t border-hairline px-4 py-4 sm:px-5">
                    <Label className="mb-3">{copy.proof.byAgent}</Label>
                    <ul className="flex flex-col gap-2.5">
                      {lift.byAgent.map((row) => (
                        <li key={row.agent} className="grid grid-cols-[112px_minmax(0,1fr)_88px] items-center gap-3">
                          <AgentName agent={row.agent} className="text-[12px]" />
                          <span aria-hidden className="relative h-1.5 overflow-hidden rounded-full bg-sunken">
                            <span className="absolute inset-y-0 left-0 rounded-full bg-fg" style={{ width: `${row.after}%` }} />
                            <span className="absolute inset-y-0 left-0 rounded-full bg-data-grey" style={{ width: `${row.before}%` }} />
                          </span>
                          <span className="text-right font-mono text-[11.5px] text-fg-secondary tabular-nums">
                            {row.before}% → <span className="text-fg">{row.after}%</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="border-t border-hairline px-4 py-3 text-[12px] text-fg-muted sm:px-5">{copy.proof.noData}</p>
                )}
              </Panel>

              {fix.number === "214" ? (
                <Panel aria-labelledby="agents-see-title">
                  <PanelHeader id="agents-see-title" title={copy.proof.agentsTitle} sub={copy.proof.agentsSub} />
                  <div className="grid md:grid-cols-2">
                    {[
                      { label: copy.proof.before, lines: copy.proof.agentBefore, bad: true },
                      { label: copy.proof.after, lines: copy.proof.agentAfter, bad: false },
                    ].map((side, i) => (
                      <div key={side.label} className={cn("flex flex-col gap-2.5 p-4 sm:p-5", i === 1 && "border-t border-hairline md:border-t-0 md:border-l")}>
                        <Label>{side.label}</Label>
                        <p className="font-mono text-[12px] text-fg">{side.lines[0]}</p>
                        <pre className={cn("rounded-control border px-3 py-2 font-mono text-[11.5px] leading-5 whitespace-pre-wrap", side.bad ? "border-mark/25 bg-mark/3 text-fg" : "border-hairline bg-sunken/50 text-fg")}>
                          {side.lines[1]}
                        </pre>
                        <p className={cn("text-[12.5px]", side.bad ? "text-accent" : "text-fg")}>{side.lines[2]}</p>
                      </div>
                    ))}
                  </div>
                </Panel>
              ) : null}

              {cluster && !history ? (
                <Panel aria-labelledby="impact-title">
                  <PanelHeader id="impact-title" title={copy.proof.impactTitle} />
                  <dl className="grid sm:grid-cols-3">
                    {[
                      { label: copy.proof.impact.accounts, value: int(stuckBy(cluster.id)) },
                      { label: copy.proof.impact.mrr, value: moneyExact(mrrAtRisk(cluster.id)) },
                      ...(fix.number === "214" ? [{ label: copy.proof.impact.picks, value: `${pickBefore}% → ${pickAfter}%` }] : []),
                    ].map((stat, i) => (
                      <div key={stat.label} className={cn("flex flex-col gap-1.5 px-4 py-4 sm:px-5", i > 0 && "border-t border-hairline sm:border-t-0 sm:border-l")}>
                        <dt className="text-[12px] text-fg-secondary">{stat.label}</dt>
                        <dd className="font-display text-[22px] leading-none font-semibold tracking-[-0.015em] text-fg tabular-nums font-stretch-92%">{stat.value}</dd>
                      </div>
                    ))}
                  </dl>
                </Panel>
              ) : null}
            </TabsContent>

            <TabsContent value="changes">
              <DiffView files={fix.files} />
            </TabsContent>
          </Tabs>
        </div>

        <div className="flex min-w-0 flex-col gap-4 xl:col-span-4">
          {state === "merged" && !history ? <SinceMerge fix={fix} /> : null}
          {fix.note ? (
            <Panel>
              <p className="px-4 py-3.5 text-[13px] leading-5 text-fg-body sm:px-5">{fix.note}</p>
            </Panel>
          ) : null}
          <Checks fix={fix} lift={lift} />
          <Panel aria-labelledby="why-title">
            <PanelHeader id="why-title" title={copy.why} />
            <div className="flex flex-col gap-3 p-4 sm:p-5">
              <p className="text-[13px] leading-[1.55] text-fg-body">
                <Inline text={fix.body} />
              </p>
              {cluster ? (
                <Link
                  href={`/demo/failures/${cluster.id}`}
                  className="group flex items-center justify-between gap-3 rounded-control border border-hairline px-3 py-2.5 transition-colors hover:border-hairline-strong"
                >
                  <span className="flex flex-col gap-0.5">
                    <span className="font-mono text-[11px] text-fg-muted">{copy.cluster}</span>
                    <span className="text-[13px] font-medium text-fg">{cluster.label}</span>
                    <span className="text-[12px] text-fg-secondary">
                      {cluster.pct}% · {clusterCopy[cluster.id].endpoint}
                    </span>
                  </span>
                  <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 text-fg-muted transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
                </Link>
              ) : null}
            </div>
          </Panel>
        </div>
      </div>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-2">
            <DialogTitle>{copy.actions.confirmTitle(fix.number)}</DialogTitle>
            <DialogDescription>{copy.actions.confirmBody}</DialogDescription>
          </div>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">{copy.actions.cancel}</Button>
            </DialogClose>
            <Button
              onClick={() => {
                merge(fix.number);
                setConfirming(false);
              }}
            >
              <GitMerge aria-hidden strokeWidth={1.5} />
              {copy.actions.confirm}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DemoPage>
  );
}
