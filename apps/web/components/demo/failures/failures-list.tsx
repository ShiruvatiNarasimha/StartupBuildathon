"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { demoCopy } from "@/content/demo/copy";
import { clusterCopy, longTail } from "@/content/demo/failures";
import { labAgentsAffected } from "@/lib/demo/clusters";
import { countFailures, LAB_AGENTS, TRIALS } from "@/lib/demo/lab";
import { int, money, moneyExact } from "@/lib/demo/format";
import { CLUSTER_BASE, TOTAL_STUCK, mrrAtRisk, stuckBy } from "@/lib/demo/model";
import { useDemo } from "@/lib/demo/store";
import { dayStart, formatDay } from "@/lib/demo/time";
import { DemoPage, PageTitle } from "../ui/page";
import { Panel, PanelHeader } from "../ui/panel";
import { Meter } from "../ui/primitives";
import { FixPill } from "./fix-pill";

const { failures, common } = demoCopy;
const TAIL_PCT = 100 - CLUSTER_BASE.reduce((s, c) => s + c.pct, 0);
const top = Math.max(...CLUSTER_BASE.map((c) => c.pct), TAIL_PCT);

export function FailuresList() {
  const { fixed, latestRun } = useDemo();
  const [tailOpen, setTailOpen] = useState(false);
  const atRisk = [...CLUSTER_BASE.filter((c) => !fixed.has(c.id)).map((c) => mrrAtRisk(c.id)), mrrAtRisk("other")].reduce((s, v) => s + v, 0);
  const cols = failures.columns;

  return (
    <DemoPage crumbs={[{ label: failures.title }]}>
      <PageTitle title={failures.title} sub={failures.sub} />

      <div className="flex flex-col gap-4">
        <Panel>
          <dl className="grid divide-hairline sm:grid-cols-3 sm:divide-x">
            {[
              { label: failures.summary.stuck, value: int(TOTAL_STUCK) },
              { label: failures.summary.risk, value: money(atRisk), red: true },
              { label: failures.summary.trials, value: `${countFailures(latestRun.matrix)} ${common.of} ${TRIALS}` },
            ].map((stat, i) => (
              <div key={stat.label} className={cn("flex flex-col gap-1.5 px-4 py-4 sm:px-5", i > 0 && "border-t border-hairline sm:border-t-0")}>
                <dt className="text-[12px] text-fg-secondary">{stat.label}</dt>
                <dd className={cn("font-display text-[26px] leading-none font-semibold tracking-[-0.02em] tabular-nums font-stretch-92%", stat.red ? "text-accent" : "text-fg")}>
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-[13px]">
              <thead>
                <tr className="h-9 border-b border-hairline bg-sunken/50 font-mono text-[11px] text-fg-muted">
                  <th scope="col" className="px-4 text-left font-normal sm:px-5">{cols.cause}</th>
                  <th scope="col" className="w-56 px-3 text-left font-normal">{cols.share}</th>
                  <th scope="col" className="px-3 text-right font-normal">{cols.accounts}</th>
                  <th scope="col" className="px-3 text-right font-normal">{cols.agents}</th>
                  <th scope="col" className="px-3 text-right font-normal">{cols.lab}</th>
                  <th scope="col" className="px-3 text-right font-normal">{cols.risk}</th>
                  <th scope="col" className="px-4 text-left font-normal sm:px-5">{cols.fix}</th>
                </tr>
              </thead>
              <tbody>
                {CLUSTER_BASE.map((cluster, i) => {
                  const done = fixed.has(cluster.id);
                  return (
                    <tr key={cluster.id} className="group h-16 border-b border-hairline hover:bg-sunken/35">
                      <th scope="row" className="px-4 text-left font-normal sm:px-5">
                        <Link href={`/demo/failures/${cluster.id}`} className="flex flex-col gap-1 rounded-[4px]">
                          <span className={cn("text-[13.5px] font-medium text-fg group-hover:underline group-hover:decoration-fg/25 group-hover:underline-offset-4", done && "text-fg-secondary line-through decoration-fg-muted/50")}>
                            {cluster.label}
                          </span>
                          <span className="font-mono text-[11px] text-fg-muted">{clusterCopy[cluster.id].sources[0]?.path}</span>
                        </Link>
                      </th>
                      <td className="px-3">
                        <span className="flex items-center gap-3">
                          <Meter value={cluster.pct} max={top} tone={i === 0 && !done ? "red" : "grey"} className="w-32" />
                          <span className="font-mono text-[12.5px] text-fg tabular-nums">{cluster.pct}%</span>
                        </span>
                      </td>
                      <td className="px-3 text-right font-mono text-[12.5px] text-fg tabular-nums">{int(stuckBy(cluster.id))}</td>
                      <td className="px-3 text-right font-mono text-[12.5px] text-fg-body tabular-nums">
                        {labAgentsAffected(latestRun, cluster.id).length} {common.of} {LAB_AGENTS.length}
                      </td>
                      <td className="px-3 text-right font-mono text-[12.5px] text-fg-body tabular-nums">{countFailures(latestRun.matrix, cluster.id)}</td>
                      <td className={cn("px-3 text-right font-mono text-[12.5px] tabular-nums", done ? "text-fg-muted line-through" : "text-fg")}>
                        {moneyExact(mrrAtRisk(cluster.id))}
                        {failures.perMonth}
                      </td>
                      <td className="px-4 sm:px-5">
                        <FixPill number={clusterCopy[cluster.id].fix} />
                      </td>
                    </tr>
                  );
                })}
                <tr className="h-14 border-b border-hairline hover:bg-sunken/35">
                  <th scope="row" className="px-4 text-left font-normal sm:px-5">
                    <button type="button" onClick={() => setTailOpen((o) => !o)} aria-expanded={tailOpen} className="flex items-center gap-2 rounded-[4px] text-left">
                      <ChevronRight aria-hidden strokeWidth={1.5} className={cn("size-3.5 text-fg-muted transition-transform duration-(--dur-micro)", tailOpen && "rotate-90")} />
                      <span className="flex flex-col gap-0.5">
                        <span className="text-[13.5px] text-fg">{failures.longTail.label}</span>
                        <span className="text-[11.5px] text-fg-muted">{failures.longTail.note(longTail.length)}</span>
                      </span>
                    </button>
                  </th>
                  <td className="px-3">
                    <span className="flex items-center gap-3">
                      <Meter value={TAIL_PCT} max={top} tone="grey" className="w-32" />
                      <span className="font-mono text-[12.5px] text-fg tabular-nums">{TAIL_PCT}%</span>
                    </span>
                  </td>
                  <td className="px-3 text-right font-mono text-[12.5px] text-fg tabular-nums">{int(stuckBy("other"))}</td>
                  <td className="px-3 text-right font-mono text-[12.5px] text-fg-body tabular-nums">
                    {labAgentsAffected(latestRun, "other").length} {common.of} {LAB_AGENTS.length}
                  </td>
                  <td className="px-3 text-right font-mono text-[12.5px] text-fg-body tabular-nums">{countFailures(latestRun.matrix, "other")}</td>
                  <td className="px-3 text-right font-mono text-[12.5px] text-fg tabular-nums">
                    {moneyExact(mrrAtRisk("other"))}
                    {failures.perMonth}
                  </td>
                  <td className="px-4 sm:px-5" />
                </tr>
                {tailOpen
                  ? longTail.map((item) => (
                      <tr key={item.label} className="h-10 border-b border-hairline bg-sunken/25 text-[12.5px]">
                        <th scope="row" className="py-2 pr-4 pl-11 text-left font-normal text-fg-body sm:pr-5 sm:pl-12">
                          <Link href={`/demo/accounts?cause=other&q=${encodeURIComponent(item.label)}`} className="hover:underline hover:decoration-fg/25 hover:underline-offset-4">
                            {item.label}
                          </Link>
                        </th>
                        <td className="px-3 font-mono text-[12px] text-fg-muted tabular-nums">{Math.round((item.accounts / TOTAL_STUCK) * 100)}%</td>
                        <td className="px-3 text-right font-mono text-[12px] text-fg-body tabular-nums">{item.accounts}</td>
                        <td colSpan={4} />
                      </tr>
                    ))
                  : null}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel aria-labelledby="history-title">
          <PanelHeader id="history-title" title={failures.history.title} sub={failures.history.sub} />
          <ul>
            {failures.history.items.map((item) => (
              <li key={item.fix} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-hairline px-4 py-3 last:border-b-0 sm:px-5">
                <span className="text-[13px] text-fg-body">{item.label}</span>
                <span className="flex items-center gap-4 font-mono text-[12px] text-fg-muted">
                  <span>{formatDay(dayStart(item.day))}</span>
                  <span className="text-fg">{failures.history.lift(item.lift)}</span>
                  <FixPill number={item.fix} />
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </DemoPage>
  );
}
