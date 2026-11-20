"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { ArrowRight, GitMerge } from "lucide-react";
import Link from "next/link";
import { benchmarkCopy } from "@/content/demo/copy-insights";
import { Inline } from "@/lib/inline";
import { pct } from "@/lib/demo/format";
import { LAB_AGENTS, OPEN_PROMPTS_PER_AGENT, RUNS, VENDORS, vendorShare, type Vendor } from "@/lib/demo/lab";
import { useDemo, useFixStatus } from "@/lib/demo/store";
import { formatDay } from "@/lib/demo/time";
import { LineChart } from "../ui/line-chart";
import { DemoPage, PageTitle } from "../ui/page";
import { Panel, PanelHeader } from "../ui/panel";
import { AgentName, Meter } from "../ui/primitives";

const copy = benchmarkCopy;
const nightly = [...RUNS].reverse();
const TOTAL = LAB_AGENTS.length * OPEN_PROMPTS_PER_AGENT;
const TONES: Record<Vendor, string> = { Postbox: "bg-fg", Relaymail: "bg-fg/40", Sendwell: "bg-fg/22", Letterkit: "bg-fg/12" };

export function BenchmarkPage() {
  const { latestRun } = useDemo();
  const fix = useFixStatus("214");
  const shares = vendorShare(latestRun.picks);
  const ranked = [...VENDORS].sort((a, b) => shares[b] - shares[a]);
  const rank = ranked.indexOf("Postbox") + 1;
  const max = Math.max(...Object.values(shares));

  return (
    <DemoPage crumbs={[{ label: copy.title }]}>
      <PageTitle title={copy.title} sub={copy.sub} />

      <div className="flex flex-col gap-4">
        <div className="grid gap-4 xl:grid-cols-12">
          <Panel aria-labelledby="share-title" className="xl:col-span-5">
            <PanelHeader id="share-title" title={copy.share.title} sub={copy.share.sub(latestRun.id)} />
            <div className="flex flex-col gap-5 p-4 sm:p-5">
              <div className="flex items-baseline gap-3">
                <span className="font-display text-[40px] leading-none font-semibold tracking-[-0.03em] text-fg tabular-nums font-stretch-92%">{pct(shares.Postbox / TOTAL)}</span>
                <span className="text-[13px] text-fg-secondary">
                  {copy.share.rankLabel}: <span className="font-mono text-fg">{copy.share.rank(rank, VENDORS.length)}</span>
                </span>
              </div>
              <ul className="flex flex-col gap-3">
                {ranked.map((vendor) => (
                  <li key={vendor} className="grid grid-cols-[96px_minmax(0,1fr)_40px] items-center gap-3">
                    <span className={cn("text-[13px]", vendor === "Postbox" ? "font-medium text-fg" : "text-fg-body")}>
                      {vendor}
                      {vendor === "Postbox" ? <span className="ml-1.5 font-mono text-[11px] font-normal text-fg-muted">{copy.share.you}</span> : null}
                    </span>
                    <Meter value={shares[vendor]} max={max} tone={vendor === "Postbox" ? "ink" : "grey"} className="h-2" />
                    <span className="text-right font-mono text-[12.5px] text-fg tabular-nums">{pct(shares[vendor] / TOTAL)}</span>
                  </li>
                ))}
              </ul>
              <p className="text-[12px] text-fg-muted">{copy.fictional}</p>
            </div>
          </Panel>

          <Panel aria-labelledby="bench-trend-title" className="xl:col-span-7">
            <PanelHeader id="bench-trend-title" title={copy.trend.title}>
              <ul className="flex items-center gap-4 font-mono text-[11px] text-fg-secondary">
                <li className="flex items-center gap-1.5">
                  <span aria-hidden className="h-0.5 w-3 rounded-full bg-fg" />
                  {copy.trend.you}
                </li>
                <li className="flex items-center gap-1.5">
                  <span aria-hidden className="h-0.5 w-3 rounded-full bg-data-grey" />
                  {copy.trend.leader}
                </li>
              </ul>
            </PanelHeader>
            <div className="h-72 p-4 sm:p-5">
              <LineChart
                series={[
                  { id: "leader", label: copy.trend.leader, values: nightly.map((run) => vendorShare(run.picks).Relaymail / TOTAL), tone: "grey" },
                  { id: "you", label: copy.trend.you, values: nightly.map((run) => vendorShare(run.picks).Postbox / TOTAL), tone: "ink", area: true },
                ]}
                labels={nightly.map((run) => formatDay(run.startedAt))}
                format={(v) => pct(v)}
                min={0}
                max={0.6}
                ticks={[0, 0.2, 0.4, 0.6]}
                ariaLabel={`${copy.share.title} by night, ${copy.trend.you} against ${copy.trend.leader}.`}
              />
            </div>
          </Panel>
        </div>

        <div className="grid gap-4 xl:grid-cols-12">
          <Panel aria-labelledby="reasons-title" className="xl:col-span-7">
            <PanelHeader id="reasons-title" title={copy.reasons.title} sub={copy.reasons.sub} />
            <ul className="flex flex-col">
              {copy.reasons.items.map((reason, i) => {
                const fixedBy = copy.reasons.fixedBy[i];
                return (
                  <li key={reason.text} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 border-b border-hairline px-4 py-3.5 last:border-b-0 sm:px-5">
                    <span className={cn("text-[13px] leading-5", fixedBy ? "text-fg-muted line-through decoration-fg-muted/50" : "text-fg-body")}>
                      <Inline text={reason.text} />
                    </span>
                    <span className="flex items-center gap-3">
                      {fixedBy ? (
                        <Link href={`/demo/fixes/${fixedBy}`} className="inline-flex items-center gap-1 font-mono text-[11px] text-fg-secondary hover:text-fg">
                          <GitMerge aria-hidden strokeWidth={1.5} className="size-3" />
                          {copy.reasons.fixedNote(fixedBy)}
                        </Link>
                      ) : null}
                      <span className="w-24 text-right font-mono text-[12.5px] text-fg tabular-nums">
                        {reason.pct}% <span className="text-fg-muted">{copy.reasons.runs}</span>
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel aria-labelledby="topfix-title" className="xl:col-span-5">
            <PanelHeader id="topfix-title" title={copy.topFix.title} />
            <div className="flex flex-col gap-4 p-4 sm:p-5">
              <p className="text-[14px] leading-[1.55] text-fg">
                <Inline text={copy.topFix.text} />
              </p>
              <Link href="/demo/fixes/214" className="group inline-flex w-fit items-center gap-1.5 text-[13px] font-medium text-fg">
                {fix.status === "merged" ? copy.topFix.merged("214") : copy.topFix.open("214")}
                <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Panel>
        </div>

        <Panel aria-labelledby="bench-agents-title">
          <PanelHeader id="bench-agents-title" title={copy.byAgent.title} sub={copy.byAgent.sub} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead>
                <tr className="h-9 border-b border-hairline bg-sunken/50 font-mono text-[11px] text-fg-muted">
                  <th scope="col" className="px-4 text-left font-normal sm:px-5">{copy.byAgent.columns.agent}</th>
                  <th scope="col" className="px-3 text-right font-normal">{copy.byAgent.columns.postbox}</th>
                  <th scope="col" className="px-3 text-left font-normal">{copy.byAgent.columns.top}</th>
                  <th scope="col" className="w-[40%] px-4 text-left font-normal sm:px-5">{copy.byAgent.columns.split}</th>
                </tr>
              </thead>
              <tbody>
                {LAB_AGENTS.map((agent) => {
                  const picks = latestRun.picks[agent];
                  const top = [...VENDORS].sort((a, b) => picks[b] - picks[a])[0] ?? "Relaymail";
                  return (
                    <tr key={agent} className="h-11 border-b border-hairline last:border-b-0">
                      <th scope="row" className="px-4 text-left font-normal sm:px-5">
                        <AgentName agent={agent} />
                      </th>
                      <td className="px-3 text-right font-mono text-[12.5px] text-fg tabular-nums">
                        {picks.Postbox} <span className="text-fg-muted">/ {OPEN_PROMPTS_PER_AGENT}</span>
                      </td>
                      <td className="px-3 text-[13px] text-fg-body">{top}</td>
                      <td className="px-4 sm:px-5">
                        <span className="flex h-3 overflow-hidden rounded-[3px]">
                          {VENDORS.map((vendor) =>
                            picks[vendor] ? (
                              <span key={vendor} title={`${vendor} · ${picks[vendor]}`} className={cn("h-full border-r border-raised last:border-r-0", TONES[vendor])} style={{ width: `${(picks[vendor] / OPEN_PROMPTS_PER_AGENT) * 100}%` }} />
                            ) : null,
                          )}
                        </span>
                      </td>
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
