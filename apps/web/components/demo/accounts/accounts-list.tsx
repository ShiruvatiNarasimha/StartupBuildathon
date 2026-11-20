"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ledgerline/ui/dropdown-menu";
import { cn } from "@ledgerline/ui/lib/cn";
import { SegmentedToggle } from "@ledgerline/ui/segmented-toggle";
import { ArrowDown, ChevronDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { demoCopy } from "@/content/demo/copy";
import { accountsCopy } from "@/content/demo/copy-production";
import { ACCOUNTS, type Account } from "@/lib/demo/accounts";
import { int, money } from "@/lib/demo/format";
import { FUNNEL_AGENTS, isFunnelAgent, type Cause, type FunnelAgent } from "@/lib/demo/model";
import { useFeed } from "@/lib/demo/store";
import { formatAgo, formatDay } from "@/lib/demo/time";
import { DemoPage, PageTitle } from "../ui/page";
import { Panel } from "../ui/panel";
import { AgentName, Empty, IconButton, controlClass } from "../ui/primitives";
import { ProgressDots } from "./progress-dots";

const copy = accountsCopy;
const { common } = demoCopy;
const PAGE = 50;
type StageFilter = keyof typeof copy.stages;
type Sort = "signedUp" | "lastSeen" | "mrr";
const CAUSES: Cause[] = ["403-on-first-send", "deprecated-sdk-call", "mcp-schema-mismatch", "other"];

const stageMatches = (account: Account, filter: StageFilter, recovered: boolean) => {
  const stage = recovered && account.stage === "key" ? "working" : account.stage;
  if (filter === "all") return true;
  if (filter === "stuck") return stage === "key";
  if (filter === "working") return stage === "working" || stage === "paid";
  return stage === filter;
};

export function AccountsList() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { recoveries } = useFeed();
  const recovered = useMemo(() => new Set(recoveries.map((r) => r.account)), [recoveries]);

  const stageParam = params.get("stage") as StageFilter | null;
  const agentParam = params.get("agent");
  const causeParam = params.get("cause") as Cause | null;
  const [stage, setStage] = useState<StageFilter>(stageParam && stageParam in copy.stages ? stageParam : causeParam ? "stuck" : "all");
  const [agent, setAgent] = useState<FunnelAgent | "any">(agentParam && isFunnelAgent(agentParam) ? agentParam : "any");
  const [cause, setCause] = useState<Cause | "any">(causeParam && CAUSES.includes(causeParam) ? causeParam : "any");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [sort, setSort] = useState<Sort>("signedUp");
  const [page, setPage] = useState(0);

  const sync = (next: Record<string, string | null>) => {
    const qs = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) qs.set(key, value);
      else qs.delete(key);
    }
    const s = qs.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = ACCOUNTS.filter(
      (a) =>
        stageMatches(a, stage, recovered.has(a.id)) &&
        (agent === "any" || a.agent === agent) &&
        (cause === "any" || a.cause === cause) &&
        (!q || a.name.includes(q) || a.id.includes(q) || (a.otherCause?.toLowerCase().includes(q) ?? false)),
    );
    if (sort === "lastSeen") return [...filtered].sort((a, b) => b.lastSeenAt - a.lastSeenAt);
    if (sort === "mrr") return [...filtered].sort((a, b) => b.mrr - a.mrr || b.signedUpAt - a.signedUpAt);
    return filtered;
  }, [stage, agent, cause, query, sort, recovered]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const shown = rows.slice(current * PAGE, current * PAGE + PAGE);
  const filtered = stage !== "all" || agent !== "any" || cause !== "any" || query;

  const stageOptions = (Object.keys(copy.stages) as StageFilter[]).map((id) => ({ value: id, label: copy.stages[id] }));
  const sortHeader = (id: Sort, label: string, className?: string) => (
    <th scope="col" aria-sort={sort === id ? "descending" : "none"} className={cn("px-3 font-normal", className)}>
      <button type="button" onClick={() => setSort(id)} className={cn("inline-flex items-center gap-1 rounded-[4px] hover:text-fg", sort === id && "text-fg")}>
        {label}
        {sort === id ? <ArrowDown aria-hidden strokeWidth={1.5} className="size-3" /> : null}
      </button>
    </th>
  );

  return (
    <DemoPage crumbs={[{ label: copy.title }]}>
      <PageTitle title={copy.title} sub={copy.sub(int(ACCOUNTS.length))} />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="-mx-4 max-w-[calc(100vw)] overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <SegmentedToggle
            label={copy.stageLabel}
            value={stage}
            onValueChange={(value) => {
              setStage(value);
              setPage(0);
              sync({ stage: value === "all" ? null : value });
            }}
            options={stageOptions}
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(controlClass, agent !== "any" && "border-fg/30 text-fg")}>
            <span className="text-fg-secondary">{copy.agentLabel}</span>
            <span className="font-mono text-[12px]">{agent === "any" ? demoCopy.live.filters.any : agent}</span>
            <ChevronDown aria-hidden strokeWidth={1.5} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>{copy.agentLabel}</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={agent}
              onValueChange={(value) => {
                setAgent(value as FunnelAgent | "any");
                setPage(0);
                sync({ agent: value === "any" ? null : value });
              }}
            >
              <DropdownMenuRadioItem value="any">{copy.anyAgent}</DropdownMenuRadioItem>
              <DropdownMenuSeparator />
              {FUNNEL_AGENTS.map((a) => (
                <DropdownMenuRadioItem key={a} value={a} className="font-mono text-[12.5px]">
                  {a}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(controlClass, cause !== "any" && "border-fg/30 text-fg")}>
            <span className="text-fg-secondary">{copy.causeLabel}</span>
            <span className="text-[12.5px]">{cause === "any" ? demoCopy.live.filters.any : common.causes[cause]}</span>
            <ChevronDown aria-hidden strokeWidth={1.5} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>{copy.causeLabel}</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={cause}
              onValueChange={(value) => {
                setCause(value as Cause | "any");
                setPage(0);
                if (value !== "any") setStage("stuck");
                sync({ cause: value === "any" ? null : value, stage: value === "any" ? (stage === "all" ? null : stage) : "stuck" });
              }}
            >
              <DropdownMenuRadioItem value="any">{copy.anyCause}</DropdownMenuRadioItem>
              <DropdownMenuSeparator />
              {CAUSES.map((c) => (
                <DropdownMenuRadioItem key={c} value={c}>
                  {common.causes[c]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <label className="relative flex h-8 min-w-44 flex-1 items-center sm:max-w-72">
          <span className="sr-only">{copy.search}</span>
          <Search aria-hidden strokeWidth={1.5} className="pointer-events-none absolute left-2.5 size-3.5 text-fg-muted" />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(0);
            }}
            placeholder={copy.search}
            className="h-full w-full rounded-control border border-hairline bg-raised pr-2.5 pl-8 text-[13px] text-fg outline-none transition-colors placeholder:text-fg-muted hover:border-hairline-strong focus:border-fg/40"
          />
        </label>
        {filtered ? (
          <button
            type="button"
            onClick={() => {
              setStage("all");
              setAgent("any");
              setCause("any");
              setQuery("");
              setPage(0);
              router.replace(pathname, { scroll: false });
            }}
            className="inline-flex h-8 items-center gap-1 rounded-control px-2 text-[12.5px] text-fg-secondary transition-colors hover:bg-fg/5 hover:text-fg"
          >
            <X aria-hidden strokeWidth={1.5} className="size-3.5" />
            {copy.clear}
          </button>
        ) : null}
      </div>

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-[13px]">
            <thead>
              <tr className="h-9 border-b border-hairline bg-sunken/50 font-mono text-[11px] text-fg-muted">
                <th scope="col" className="px-4 text-left font-normal sm:px-5">{copy.columns.account}</th>
                <th scope="col" className="px-3 text-left font-normal">{copy.columns.agent}</th>
                {sortHeader("signedUp", copy.columns.signedUp, "text-left")}
                <th scope="col" className="px-3 text-left font-normal">{copy.columns.progress}</th>
                <th scope="col" className="px-3 text-left font-normal">{copy.columns.blocked}</th>
                {sortHeader("lastSeen", copy.columns.lastSeen, "text-left")}
                {sortHeader("mrr", copy.columns.mrr, "pr-4 text-right sm:pr-5")}
              </tr>
            </thead>
            <tbody>
              {shown.map((account) => {
                const isRecovered = recovered.has(account.id) && account.stage === "key";
                const stage = isRecovered ? "working" : account.stage;
                return (
                  <tr key={account.id} className="group h-12 border-b border-hairline last:border-b-0 hover:bg-sunken/35">
                    <th scope="row" className="px-4 text-left font-normal sm:px-5">
                      <Link href={`/demo/accounts/${account.id}`} className="flex flex-col rounded-[4px]">
                        <span className="text-[13px] text-fg group-hover:underline group-hover:decoration-fg/25 group-hover:underline-offset-4">{account.name}</span>
                        <span className="font-mono text-[11px] text-fg-muted">{account.id}</span>
                      </Link>
                    </th>
                    <td className="px-3">
                      <AgentName agent={account.agent} className="text-[12px]" />
                    </td>
                    <td className="px-3 font-mono text-[12px] text-fg-secondary">{formatDay(account.signedUpAt)}</td>
                    <td className="px-3">
                      <span className="flex items-center gap-2">
                        <ProgressDots stage={stage} stuck={stage === "key"} />
                        {isRecovered ? <span className="rounded-[4px] bg-fg px-1 py-px font-mono text-[10px] text-surface">{copy.recovered}</span> : null}
                      </span>
                    </td>
                    <td className="px-3 text-[12.5px]">
                      {stage === "key" && account.cause ? (
                        <span className="text-accent">{account.cause === "other" ? account.otherCause : common.causes[account.cause]}</span>
                      ) : (
                        <span className="text-fg-muted">{common.noValue}</span>
                      )}
                    </td>
                    <td className="px-3 font-mono text-[12px] text-fg-secondary">{formatAgo(account.lastSeenAt)}</td>
                    <td className="pr-4 pl-3 text-right font-mono text-[12.5px] text-fg tabular-nums sm:pr-5">{account.mrr ? money(account.mrr) : <span className="text-fg-muted">{common.noValue}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {shown.length === 0 ? <Empty title={copy.empty} /> : null}
        </div>
        <div className="flex h-11 items-center justify-between gap-4 border-t border-hairline px-4 font-mono text-[11.5px] text-fg-secondary sm:px-5">
          <span>{copy.pagination(int(rows.length ? current * PAGE + 1 : 0), int(Math.min(rows.length, current * PAGE + PAGE)), int(rows.length))}</span>
          <span className="flex items-center gap-1">
            <IconButton aria-label={copy.prev} disabled={current === 0} onClick={() => setPage(current - 1)}>
              <ChevronLeft aria-hidden strokeWidth={1.5} />
            </IconButton>
            <IconButton aria-label={copy.next} disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
              <ChevronRight aria-hidden strokeWidth={1.5} />
            </IconButton>
          </span>
        </div>
      </Panel>
    </DemoPage>
  );
}
