"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import Link from "next/link";
import { demoCopy } from "@/content/demo/copy";
import { int, money, pct } from "@/lib/demo/format";
import { agentRows, type Range } from "@/lib/demo/metrics";
import { Panel, PanelHeader } from "../ui/panel";
import { AgentName, Meter } from "../ui/primitives";
import { Sparkline } from "../ui/sparkline";

const { overview, common } = demoCopy;

/** Each agent's sessions, signups and conversion. The weakest first working call is marked. */
export function AgentsTable({ range }: { range: Range }) {
  const rows = agentRows(range);
  const fwcValues = rows.map((r) => r.fwc).filter((v): v is number => v !== null);
  const worst = Math.min(...fwcValues);
  const best = Math.max(...fwcValues);
  const label = range === "7d" ? overview.range.options[0]?.label : overview.range.options[1]?.label;
  const cols = overview.agents.columns;

  return (
    <Panel aria-labelledby="agents-title">
      <PanelHeader id="agents-title" title={overview.agents.title} sub={label} />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-[13px]">
          <thead>
            <tr className="h-8 border-b border-hairline bg-sunken/50 font-mono text-[11px] text-fg-muted">
              <th scope="col" className="px-4 text-left font-normal sm:px-5">{cols.agent}</th>
              <th scope="col" className="px-3 text-right font-normal">{cols.sessions}</th>
              <th scope="col" className="px-3 text-right font-normal">{cols.signups}</th>
              <th scope="col" className="w-44 px-3 text-left font-normal" title={overview.agents.fwcHint}>{cols.fwc}</th>
              <th scope="col" className="px-3 text-right font-normal">{cols.paid}</th>
              <th scope="col" className="px-4 text-right font-normal sm:px-5">{cols.mrr}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const funnel = row.fwc !== null;
              return (
                <tr key={row.agent} className="group h-11 border-b border-hairline last:border-b-0 hover:bg-sunken/35">
                  <th scope="row" className="px-4 text-left font-normal sm:px-5">
                    {funnel ? (
                      <Link href={`/demo/funnel?agent=${row.agent}`} className="rounded-[4px] hover:underline hover:decoration-fg/30 hover:underline-offset-4">
                        <AgentName agent={row.agent} />
                      </Link>
                    ) : (
                      <span className="flex flex-col">
                        <AgentName agent={row.agent === "mcp-client" ? common.unnamedMcp : row.agent} className={row.agent === "mcp-client" ? "font-sans text-[13px] text-fg-body" : undefined} />
                      </span>
                    )}
                  </th>
                  <td className="px-3 text-right">
                    <span className="flex items-center justify-end gap-3">
                      <Sparkline values={row.spark} tone="grey" className="hidden h-5 w-12 md:block" />
                      <span className="font-mono text-[12.5px] text-fg tabular-nums">{int(row.sessions)}</span>
                    </span>
                  </td>
                  {row.fwc === null ? (
                    <td colSpan={3} className="px-3 text-right text-[12px] text-fg-muted">
                      {overview.agents.docsOnly}
                    </td>
                  ) : (
                    <>
                      <td className="px-3 text-right font-mono text-[12.5px] text-fg-body tabular-nums">{int(row.signups ?? 0)}</td>
                      <td className="px-3">
                        <span className="flex items-center gap-3">
                          <Meter value={row.fwc} max={best} tone={row.fwc === worst ? "red" : "ink"} className="w-24" />
                          <span className={cn("font-mono text-[12.5px] tabular-nums", row.fwc === worst ? "text-accent" : "text-fg")}>{pct(row.fwc)}</span>
                        </span>
                      </td>
                      <td className="px-3 text-right font-mono text-[12.5px] text-fg-body tabular-nums">{int(row.paid ?? 0)}</td>
                    </>
                  )}
                  <td className="px-4 text-right font-mono text-[12.5px] text-fg tabular-nums sm:px-5">{row.mrr === null ? common.noValue : money(row.mrr)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
