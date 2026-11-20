"use client";

import { SegmentedToggle } from "@ledgerline/ui/segmented-toggle";
import { cn } from "@ledgerline/ui/lib/cn";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { funnelCopy } from "@/content/demo/copy-production";
import { clusterCopy } from "@/content/demo/failures";
import { int, money, pct } from "@/lib/demo/format";
import {
  ALL_AGENTS,
  CLUSTER_BASE,
  FUNNEL_AGENTS,
  FUNNEL_STEPS,
  MRR_BY_AGENT,
  MRR_COHORT,
  MRR_TOTAL,
  funnelFor,
  isFunnelAgent,
  stuckBy,
  type Cause,
  type FunnelAgent,
} from "@/lib/demo/model";
import { useFeed } from "@/lib/demo/store";
import { ACCOUNTS_BY_ID } from "@/lib/demo/accounts";
import { DemoPage, PageTitle } from "../ui/page";
import { Panel, PanelHeader } from "../ui/panel";
import { AgentName, Meter } from "../ui/primitives";

const copy = funnelCopy;
type Filter = FunnelAgent | typeof ALL_AGENTS;
const STEP_KEYS = ["docs", "signup", "key", "working", "paid"] as const;
const WORST = 3;

export function FunnelPage() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { recoveries } = useFeed();
  const initial = params.get("agent");
  const [agent, setAgent] = useState<Filter>(initial && isFunnelAgent(initial) ? initial : ALL_AGENTS);
  const [step, setStep] = useState(WORST);
  const values = funnelFor(agent);
  const top = values[0] ?? 1;
  const recovered = recoveries.filter((r) => agent === ALL_AGENTS || ACCOUNTS_BY_ID.get(r.account)?.agent === agent).length;

  const choose = (next: Filter) => {
    setAgent(next);
    router.replace(next === ALL_AGENTS ? pathname : `${pathname}?agent=${next}`, { scroll: false });
  };

  const options = [ALL_AGENTS, ...FUNNEL_AGENTS].map((a) => ({ value: a as Filter, label: a }));
  const key = STEP_KEYS[step] ?? "working";
  const lost = step === 0 ? (values[0] ?? 0) : (values[step - 1] ?? 0) - (values[step] ?? 0);
  const drill = copy.drill[key];
  const stageParam = key === "working" ? "stuck" : key === "key" ? "signup" : key === "paid" ? "working" : null;
  const agentParam = agent === ALL_AGENTS ? "" : `&agent=${agent}`;

  return (
    <DemoPage crumbs={[{ label: copy.title }]}>
      <PageTitle title={copy.title} sub={copy.sub}>
        <div className="-mx-4 max-w-[calc(100vw-2rem)] overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <SegmentedToggle label={copy.filterLabel} value={agent} onValueChange={choose} options={options} />
        </div>
      </PageTitle>

      <div className="flex flex-col gap-4">
        <Panel>
          <div role="tablist" aria-label={copy.title} className="grid grid-cols-5">
            {FUNNEL_STEPS.map((label, i) => {
              const value = values[i] ?? 0;
              const previous = i ? (values[i - 1] ?? 0) : value;
              const conversion = i ? value / (previous || 1) : 1;
              const worst = i === WORST;
              const active = i === step;
              return (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStep(i)}
                  className={cn(
                    "group relative flex min-w-0 flex-col gap-3 px-2 pt-4 pb-4 text-left transition-colors duration-(--dur-micro) sm:px-5",
                    i > 0 && "border-l border-hairline",
                    active ? "bg-sunken/45" : "hover:bg-sunken/25",
                  )}
                >
                  <span className="flex min-h-8 flex-col gap-0.5">
                    <span className={cn("truncate text-[11.5px] sm:text-[12px]", active ? "text-fg" : "text-fg-secondary")}>{label}</span>
                    {worst ? <span className="hidden font-mono text-[10.5px] text-accent sm:block">{copy.worst}</span> : null}
                  </span>
                  <span className="font-display text-[18px] leading-none font-semibold tracking-[-0.02em] text-fg tabular-nums font-stretch-92% sm:text-[26px]">{int(value)}</span>
                  {/* The bar sits in front of a ghost of the previous step, so the drop is visible. */}
                  <span aria-hidden className="relative block h-36 sm:h-44">
                    <span className="absolute bottom-0 left-0 w-3/4 rounded-t-[4px] bg-sunken" style={{ height: `${(previous / top) * 100}%` }} />
                    <span
                      className={cn("absolute inset-y-0 left-0 w-3/4 origin-bottom transition-transform duration-(--dur-base) ease-out", worst ? "bg-mark" : "bg-fg/55")}
                      style={{ transform: `scaleY(${value / top})` }}
                    />
                  </span>
                  <span className="flex flex-col gap-0.5 font-mono text-[10.5px] sm:text-[11px]">
                    <span className={cn(worst ? "text-accent" : "text-fg")}>{i ? copy.ofPrevious(pct(conversion)) : " "}</span>
                    <span className="text-fg-muted">{i ? copy.dropped(int(previous - value)) : " "}</span>
                  </span>
                  {worst && recovered > 0 ? <span className="font-mono text-[10.5px] text-fg">{copy.recovered(recovered)}</span> : null}
                  <span aria-hidden className={cn("absolute inset-x-0 bottom-0 h-0.5 bg-fg transition-opacity", active ? "opacity-100" : "opacity-0")} />
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel aria-labelledby="drill-title">
          <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-12">
            <div className="flex flex-col gap-2 lg:col-span-5">
              <h2 id="drill-title" className="font-display text-[20px] leading-tight font-semibold tracking-[-0.015em] text-fg font-stretch-92%">
                {drill.title(int(lost))}
              </h2>
              <p className="text-[13px] leading-5 text-fg-secondary">{drill.body}</p>
              {stageParam ? (
                <Link href={`/demo/accounts?stage=${stageParam}${agentParam}`} className="group mt-1 inline-flex w-fit items-center gap-1 text-[13px] font-medium text-fg">
                  {drill.link}
                  <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ) : "href" in drill ? (
                <Link href={drill.href} className="group mt-1 inline-flex w-fit items-center gap-1 text-[13px] font-medium text-fg">
                  {drill.link}
                  <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ) : null}
            </div>
            {key === "working" ? (
              <ul className="flex flex-col lg:col-span-7">
                {[...CLUSTER_BASE.map((c) => ({ id: c.id as Cause, label: c.label, href: `/demo/failures/${c.id}`, sub: clusterCopy[c.id].endpoint })), { id: "other" as Cause, label: copy.tail.label, href: "/demo/failures", sub: copy.tail.sub }].map(
                  (cause, i) => {
                    const n = agent === ALL_AGENTS ? stuckBy(cause.id) : stuckBy(cause.id, agent);
                    const max = agent === ALL_AGENTS ? stuckBy("403-on-first-send") : Math.max(...(["403-on-first-send", "deprecated-sdk-call", "mcp-schema-mismatch", "other"] as Cause[]).map((c) => stuckBy(c, agent)));
                    return (
                      <li key={cause.id}>
                        <Link href={cause.href} className="group grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_48px] items-center gap-4 border-b border-hairline py-2.5 last:border-b-0">
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate text-[13px] text-fg group-hover:underline group-hover:decoration-fg/25 group-hover:underline-offset-4">{cause.label}</span>
                            <span className="truncate font-mono text-[11px] text-fg-muted">{cause.sub}</span>
                          </span>
                          <Meter value={n} max={max} tone={i === 0 ? "red" : "grey"} />
                          <span className="text-right font-mono text-[12.5px] text-fg tabular-nums">{int(n)}</span>
                        </Link>
                      </li>
                    );
                  },
                )}
              </ul>
            ) : (
              <dl className="grid grid-cols-2 gap-4 lg:col-span-7">
                <div className="flex flex-col gap-1">
                  <dt className="text-[12px] text-fg-secondary">{copy.compare.mrr}</dt>
                  <dd className="font-display text-[24px] leading-none font-semibold tracking-[-0.02em] text-fg tabular-nums font-stretch-92%">
                    {money(agent === ALL_AGENTS ? MRR_TOTAL : MRR_BY_AGENT[agent])}
                  </dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="text-[12px] text-fg-secondary">{copy.cohortMrr}</dt>
                  <dd className="font-display text-[24px] leading-none font-semibold tracking-[-0.02em] text-fg tabular-nums font-stretch-92%">+{money(MRR_COHORT)}</dd>
                </div>
              </dl>
            )}
          </div>
        </Panel>

        <Panel aria-labelledby="compare-title">
          <PanelHeader id="compare-title" title={copy.compare.title} sub={copy.compare.sub} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-[13px]">
              <thead>
                <tr className="h-9 border-b border-hairline bg-sunken/50 font-mono text-[11px] text-fg-muted">
                  <th scope="col" className="px-4 text-left font-normal sm:px-5">{copy.filterLabel}</th>
                  {FUNNEL_STEPS.map((label) => (
                    <th key={label} scope="col" className="px-3 text-right font-normal">
                      {label}
                    </th>
                  ))}
                  <th scope="col" className="px-4 text-right font-normal sm:px-5">{copy.compare.mrr}</th>
                </tr>
              </thead>
              <tbody>
                {FUNNEL_AGENTS.map((row) => {
                  const v = funnelFor(row);
                  const rates = v.map((x, i) => (i ? x / (v[i - 1] || 1) : 1));
                  const worstRate = Math.min(...FUNNEL_AGENTS.map((a) => {
                    const f = funnelFor(a);
                    return (f[WORST] ?? 0) / (f[WORST - 1] || 1);
                  }));
                  return (
                    <tr key={row} className={cn("h-12 border-b border-hairline last:border-b-0", agent === row && "bg-sunken/45")}>
                      <th scope="row" className="px-4 text-left font-normal sm:px-5">
                        <button type="button" onClick={() => choose(row)} className="rounded-[4px] hover:underline hover:decoration-fg/30 hover:underline-offset-4">
                          <AgentName agent={row} />
                        </button>
                      </th>
                      {v.map((x, i) => (
                        <td key={i} className="px-3 text-right">
                          <span className="flex flex-col items-end">
                            <span className="font-mono text-[12.5px] text-fg tabular-nums">{int(x)}</span>
                            {i ? (
                              <span className={cn("font-mono text-[10.5px] tabular-nums", i === WORST && rates[i] === worstRate ? "text-accent" : "text-fg-muted")}>{pct(rates[i] ?? 0)}</span>
                            ) : null}
                          </span>
                        </td>
                      ))}
                      <td className="px-4 text-right font-mono text-[12.5px] text-fg tabular-nums sm:px-5">{money(MRR_BY_AGENT[row])}</td>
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
