"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { ArrowRight, Check, CreditCard, User } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { demoCopy } from "@/content/demo/copy";
import { accountsCopy } from "@/content/demo/copy-production";
import { clusterCopy } from "@/content/demo/failures";
import { ACCOUNTS_BY_ID, STAGES } from "@/lib/demo/accounts";
import { conf, int, money } from "@/lib/demo/format";
import { journeyFor, type JourneyEvent } from "@/lib/demo/journey";
import { rowsForAccount } from "@/lib/demo/live";
import { CLUSTER_BASE, stuckBy } from "@/lib/demo/model";
import { useFeed } from "@/lib/demo/store";
import { DAY, NOW, formatAgo, formatClock, formatDay, formatDuration } from "@/lib/demo/time";
import { DemoPage, PageTitle } from "../ui/page";
import { Panel, PanelHeader } from "../ui/panel";
import { AgentName, Empty, Label, StatusBadge } from "../ui/primitives";
import { ProgressDots } from "./progress-dots";
import { useAccountStage } from "./use-account-stage";

const copy = accountsCopy.detail;
const { common } = demoCopy;

type Row = JourneyEvent & { live?: boolean; key: string };

function EventRow({ event }: { event: Row }) {
  const person = event.surface === "dashboard";
  const billing = event.surface === "billing";
  return (
    <li className={cn("grid grid-cols-[64px_minmax(0,1fr)_auto] items-start gap-x-3 px-4 py-2 sm:grid-cols-[72px_64px_minmax(0,1fr)_auto] sm:px-5", event.milestone && "bg-sunken/30")}>
      <span className="pt-px font-mono text-[11.5px] text-fg-muted tabular-nums">{formatClock(event.t)}</span>
      <span className="hidden pt-px font-mono text-[11.5px] text-fg-muted sm:block">{common.surfaces[event.surface]}</span>
      <span className="min-w-0">
        {person || billing ? (
          <span className="flex items-center gap-2 text-[12.5px] text-fg">
            {person ? <User aria-hidden strokeWidth={1.5} className="size-3.5 text-fg-muted" /> : <CreditCard aria-hidden strokeWidth={1.5} className="size-3.5 text-fg-muted" />}
            {billing ? (
              <span>
                <span className="font-mono text-[12px]">{event.action}</span> <span className="text-fg-secondary">· {event.text}</span>
              </span>
            ) : (
              event.text
            )}
          </span>
        ) : (
          <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 font-mono text-[12px]">
            <span className={cn("break-all", event.milestone ? "font-medium text-fg" : "text-fg-body")}>{event.action}</span>
            {event.count ? <span className="text-fg-muted">×{event.count}</span> : null}
            {event.text ? <span className="font-sans text-[11.5px] text-fg-muted">{event.text}</span> : null}
            {event.live ? <span className="rounded-[4px] border border-hairline px-1 font-sans text-[10px] text-fg-secondary">{copy.liveNow}</span> : null}
          </span>
        )}
      </span>
      <span className="justify-self-end">{event.status && !billing ? <StatusBadge status={event.status} /> : null}</span>
    </li>
  );
}

export function AccountDetail({ id }: { id: string }) {
  const account = ACCOUNTS_BY_ID.get(id);
  const { rows } = useFeed();
  const { stage, recovery } = useAccountStage(id);

  const events = useMemo<Row[]>(() => {
    if (!account) return [];
    const history = journeyFor(account).map((e, i) => ({ ...e, key: `h${i}` }));
    const live = rowsForAccount(rows, account.id)
      .map((r) => ({ t: r.t, surface: r.surface, action: r.action, status: r.status, failed: /^[45]/.test(r.status), live: r.t > NOW, key: r.id, milestone: r.recovered ? ("working" as const) : undefined }))
      .reverse();
    return [...history, ...live].sort((a, b) => b.t - a.t);
  }, [account, rows]);

  if (!account) {
    return (
      <DemoPage crumbs={[{ label: copy.crumbs, href: "/demo/accounts" }, { label: id }]}>
        <Empty title={copy.notFound.title}>
          <p>{copy.notFound.body}</p>
          <Link href="/demo/accounts" className="mt-3 inline-flex font-medium text-fg underline decoration-fg/30 underline-offset-4">
            {copy.notFound.back}
          </Link>
        </Empty>
      </DemoPage>
    );
  }

  // Group by day, newest first; mark long silences between requests.
  const days: { day: string; events: Row[] }[] = [];
  for (const event of events) {
    const day = formatDay(event.t);
    const last = days[days.length - 1];
    if (last && last.day === day) last.events.push(event);
    else days.push({ day, events: [event] });
  }
  const lastSeen = events[0]?.t ?? account.lastSeenAt;
  const requests = account.requests + rowsForAccount(rows, account.id).length;
  const cluster = stage === "key" && account.cause && account.cause !== "other" ? CLUSTER_BASE.find((c) => c.id === account.cause) : undefined;
  const reached = STAGES.indexOf(stage);
  const milestones = [
    { label: accountsCopy.steps[0], at: events[events.length - 1]?.t },
    { label: accountsCopy.steps[1], at: account.signedUpAt },
    { label: accountsCopy.steps[2], at: account.keyAt },
    { label: accountsCopy.steps[3], at: recovery?.at ?? account.firstCallAt },
    { label: accountsCopy.steps[4], at: account.paidAt },
  ];

  return (
    <DemoPage crumbs={[{ label: copy.crumbs, href: "/demo/accounts" }, { label: account.name }]}>
      <PageTitle
        meta={
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11.5px] text-fg-muted">
            <span>{account.id}</span>
            <ProgressDots stage={stage} stuck={stage === "key"} />
            <span className={cn(stage === "key" ? "text-accent" : "text-fg")}>{stage === "key" ? common.stuck : common.stages[stage]}</span>
          </p>
        }
        title={account.name}
        sub={
          <>
            {copy.startedBy(account.agent, formatDay(account.signedUpAt))}, {copy.attributed(common.methodsInline[account.via], conf(account.conf))}
          </>
        }
      />

      <div className="flex flex-col gap-4">
        <Panel>
          <dl className="grid grid-cols-2 lg:grid-cols-4">
            {[
              { label: copy.stats.stage, value: stage === "key" ? common.stuck : common.stages[stage], red: stage === "key" },
              { label: copy.stats.requests, value: int(requests) },
              { label: copy.stats.mrr, value: account.mrr ? money(account.mrr) : common.noValue },
              { label: copy.stats.lastSeen, value: formatAgo(lastSeen) },
            ].map((stat, i) => (
              <div key={stat.label} className={cn("flex flex-col gap-1.5 px-4 py-4 sm:px-5", i % 2 === 1 && "border-l border-hairline", i >= 2 && "border-t border-hairline lg:border-t-0", i === 2 && "lg:border-l")}>
                <dt className="text-[12px] text-fg-secondary">{stat.label}</dt>
                <dd className={cn("font-display text-[22px] leading-none font-semibold tracking-[-0.015em] tabular-nums font-stretch-92%", stat.red ? "text-accent" : "text-fg")}>{stat.value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <div className="grid gap-4 xl:grid-cols-12">
          <Panel aria-labelledby="journey-title" className="xl:col-span-8">
            <PanelHeader id="journey-title" title={copy.journey} sub={copy.journeySub} />
            <div className="flex flex-col">
              {days.map((group, g) => {
                const next = days[g + 1];
                const gap = next ? (group.events[group.events.length - 1]?.t ?? 0) - (next.events[0]?.t ?? 0) : 0;
                return (
                  <div key={group.day}>
                    <p className="sticky top-12 z-10 border-b border-hairline bg-raised/95 px-4 py-1.5 font-mono text-[11px] text-fg-secondary backdrop-blur sm:px-5">{group.day}</p>
                    <ol className="flex flex-col py-1">
                      {group.events.map((event) => (
                        <EventRow key={event.key} event={event} />
                      ))}
                    </ol>
                    {gap > 2 * DAY ? (
                      <p className="border-y border-dashed border-hairline px-4 py-1.5 text-center font-mono text-[11px] text-fg-muted sm:px-5">{copy.silence(formatDuration(gap).replace(/ \d+ min$/, ""))}</p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Panel>

          <div className="flex min-w-0 flex-col gap-4 xl:col-span-4">
            {recovery ? (
              <p className="flex items-center gap-2 rounded-card bg-fg px-4 py-3 text-[13px] text-surface">
                <Check aria-hidden strokeWidth={2} className="size-4" />
                {copy.recovered(recovery.cause in clusterCopy ? clusterCopy[recovery.cause as keyof typeof clusterCopy].fix : "214")}
              </p>
            ) : null}

            {cluster ? (
              <Panel aria-labelledby="blocked-title">
                <PanelHeader id="blocked-title" title={copy.blocked} />
                <Link href={`/demo/failures/${cluster.id}`} className="group flex items-center justify-between gap-3 p-4 sm:p-5">
                  <span className="flex flex-col gap-1">
                    <span className="text-[14px] font-medium text-fg">{cluster.label}</span>
                    <span className="text-[12px] text-fg-secondary">
                      {cluster.pct}% · {int(stuckBy(cluster.id))} accounts · {clusterCopy[cluster.id].endpoint}
                    </span>
                    {account.cause === "deprecated-sdk-call" ? <span className="mt-1 text-[12px] leading-5 text-fg-secondary">{copy.notes.deprecated}</span> : null}
                  </span>
                  <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 shrink-0 text-fg-muted transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
                </Link>
              </Panel>
            ) : null}

            <Panel aria-labelledby="progress-title">
              <PanelHeader id="progress-title" title={copy.progress} />
              <ol className="flex flex-col px-4 py-3 sm:px-5">
                {milestones.map((m, i) => {
                  const done = i <= reached + 1 && m.at !== undefined;
                  const failed = stage === "key" && i === reached + 2;
                  return (
                    <li key={m.label} className="relative grid grid-cols-[16px_minmax(0,1fr)_auto] items-center gap-x-3 py-1.5">
                      <span aria-hidden className={cn("size-2.5 justify-self-center rounded-full border", failed ? "border-mark bg-raised" : done ? "border-fg bg-fg" : "border-hairline-strong bg-raised")} />
                      <span className={cn("text-[13px]", done ? "text-fg" : failed ? "text-accent" : "text-fg-muted")}>{m.label}</span>
                      <span className="font-mono text-[11px] text-fg-muted">{done && m.at ? formatDay(m.at) : failed ? common.stuck : ""}</span>
                    </li>
                  );
                })}
              </ol>
            </Panel>

            <Panel aria-labelledby="attribution-title">
              <PanelHeader id="attribution-title" title={copy.attribution} />
              <div className="flex flex-col gap-3 p-4 sm:p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <AgentName agent={account.agent} className="text-[16px]" />
                  <span className="font-mono text-[12px] text-fg tabular-nums">{conf(account.conf)}</span>
                </div>
                <span aria-hidden className="block h-1 overflow-hidden rounded-full bg-hairline">
                  <span className="block h-full rounded-full bg-fg" style={{ width: `${account.conf * 100}%` }} />
                </span>
                <dl className="grid grid-cols-2 gap-3 text-[12px]">
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-fg-muted">{demoCopy.live.detail.signals}</dt>
                    <dd className="text-fg">{common.methods[account.via]}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-fg-muted">{copy.sdk}</dt>
                    <dd className="font-mono text-fg">{account.sdk}</dd>
                  </div>
                </dl>
                <p className="text-[12px] leading-5 text-fg-secondary">{copy.attributionBody}</p>
              </div>
            </Panel>

            <Panel aria-labelledby="people-title">
              <PanelHeader id="people-title" title={copy.people} />
              <div className="p-4 sm:p-5">
                {account.humans.length ? (
                  <ul className="flex flex-col gap-2.5">
                    {account.humans.map((h) => (
                      <li key={h.at} className="flex items-start gap-2.5 text-[12.5px]">
                        <User aria-hidden strokeWidth={1.5} className="mt-0.5 size-3.5 shrink-0 text-fg-muted" />
                        <span className="flex flex-col">
                          <span className="text-fg">{h.text}</span>
                          <span className="font-mono text-[11px] text-fg-muted">{formatDay(h.at)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[12.5px] leading-5 text-fg-secondary">{copy.noPeople}</p>
                )}
              </div>
            </Panel>

            <Panel aria-labelledby="revenue-title">
              <PanelHeader id="revenue-title" title={copy.revenue} />
              <div className="flex flex-col gap-1 p-4 sm:p-5">
                {account.plan && account.paidAt ? (
                  <>
                    <p className="text-[14px] font-medium text-fg">{copy.plan(account.plan, money(account.mrr))}</p>
                    <Label>{copy.since(formatDay(account.paidAt))}</Label>
                  </>
                ) : (
                  <p className="text-[12.5px] text-fg-secondary">{copy.notPaying}</p>
                )}
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </DemoPage>
  );
}

