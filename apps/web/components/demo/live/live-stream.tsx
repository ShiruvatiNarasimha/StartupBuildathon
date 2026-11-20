"use client";

import { Dialog, DialogContent, DialogTitle } from "@ledgerline/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ledgerline/ui/dropdown-menu";
import { cn } from "@ledgerline/ui/lib/cn";
import { ArrowUp, ChevronDown, Pause, Play, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { demoCopy } from "@/content/demo/copy";
import type { Req } from "@/lib/demo/live";
import { AGENTS, type AgentId, type Surface } from "@/lib/demo/model";
import { useDemo, useFeed } from "@/lib/demo/store";
import { formatClock } from "@/lib/demo/time";
import { DemoPage } from "../ui/page";
import { Empty, Kbd, StatusBadge, controlClass } from "../ui/primitives";
import { RequestDetail } from "./request-detail";

const { live, common } = demoCopy;
const SURFACES: Surface[] = ["docs", "api", "mcp", "signup"];
type StatusFilter = "any" | "ok" | "error" | "403";
const GRID =
  "grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[84px_108px_44px_64px_minmax(0,1fr)_56px_60px] 2xl:grid-cols-[84px_108px_44px_64px_minmax(0,1fr)_56px_60px_96px]";

const statusMatches = (status: string, filter: StatusFilter) =>
  filter === "any" ||
  (filter === "403" && status === "403") ||
  (filter === "ok" && (/^2/.test(status) || status === "ok")) ||
  (filter === "error" && (/^[45]/.test(status) || status === "error"));

function useWide() {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia("(min-width: 1280px)");
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 1280px)").matches,
    () => true,
  );
}

function MultiFilter<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: ReadonlySet<T>;
  onChange: (next: Set<T>) => void;
}) {
  const summary = value.size === 0 ? live.filters.any : value.size === 1 ? options.find((o) => value.has(o.id))?.label : `${value.size}`;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(controlClass, value.size && "border-fg/30 text-fg")}>
        <span className="text-fg-secondary">{label}</span>
        <span className="font-mono text-[12px]">{summary}</span>
        <ChevronDown aria-hidden strokeWidth={1.5} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option.id}
            checked={value.has(option.id)}
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={(checked) => {
              const next = new Set(value);
              if (checked) next.add(option.id);
              else next.delete(option.id);
              onChange(next);
            }}
            className="font-mono text-[12.5px]"
          >
            {option.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Row({ req, selected, fresh, onSelect }: { req: Req; selected: boolean; fresh: boolean; onSelect: (id: string) => void }) {
  return (
    <li>
      <button
        type="button"
        data-req={req.id}
        onClick={() => onSelect(req.id)}
        aria-current={selected || undefined}
        className={cn(
          "relative grid h-10 w-full items-center gap-x-3 border-b border-hairline px-4 text-left font-mono text-[12px] transition-colors duration-(--dur-micro) md:h-9 lg:px-6",
          GRID,
          selected ? "bg-fg/[0.055]" : "hover:bg-sunken/45",
        )}
      >
        {selected ? <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-fg" /> : null}
        {fresh ? <span aria-hidden className={cn("live-arrive pointer-events-none absolute inset-0", req.status === "403" || req.status === "error" ? "bg-mark/8" : "bg-fg/5")} /> : null}
        <span className="relative hidden text-fg-muted tabular-nums md:block">{formatClock(req.t)}</span>
        <span className="relative hidden truncate text-fg md:block">{req.agent}</span>
        <span className="relative hidden text-fg-muted tabular-nums md:block">{req.conf.toFixed(2)}</span>
        <span className="relative hidden text-fg-muted md:block">{common.surfaces[req.surface]}</span>
        <span className="relative min-w-0 truncate text-fg-body">
          <span className="text-fg md:hidden">{req.agent} </span>
          {req.action}
          {req.recovered ? <span className="ml-2 rounded-[4px] bg-fg px-1 py-px text-[10px] text-surface">{live.recoveredTag}</span> : null}
        </span>
        <span className="relative justify-self-end md:justify-self-start">
          <StatusBadge status={req.status} />
        </span>
        <span className="relative hidden text-right text-fg-muted tabular-nums md:block">{req.latency} ms</span>
        <span className="relative hidden truncate text-fg-secondary 2xl:block">{req.account ?? common.noValue}</span>
      </button>
    </li>
  );
}

export function LiveStream() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const feed = useFeed();
  const { markGuide } = useDemo();
  const wide = useWide();

  const [agents, setAgents] = useState<Set<AgentId>>(() => new Set((params.get("agent")?.split(",") ?? []).filter((a): a is AgentId => (AGENTS as readonly string[]).includes(a))));
  const [surfaces, setSurfaces] = useState<Set<Surface>>(new Set());
  const [status, setStatus] = useState<StatusFilter>(() => (["ok", "error", "403"].includes(params.get("status") ?? "") ? (params.get("status") as StatusFilter) : "any"));
  const [query, setQuery] = useState("");
  const [paused, setPaused] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [frozen, setFrozen] = useState<readonly Req[] | null>(null);
  const selected = params.get("req");
  const list = useRef<HTMLDivElement>(null);
  const seen = useRef<Set<string> | null>(null);

  // Paused, or scrolled away from the newest rows: the list holds the rows it had at that
  // moment, and new arrivals wait behind the "new requests" button.
  const hold = useCallback(
    (nextPaused: boolean, nextScrolled: boolean) => {
      const wasHolding = paused || scrolled;
      const holding = nextPaused || nextScrolled;
      if (holding && !wasHolding) setFrozen(feed.rows);
      if (!holding) setFrozen(null);
      setPaused(nextPaused);
      setScrolled(nextScrolled);
    },
    [paused, scrolled, feed.rows],
  );

  const matches = useCallback(
    (r: Req) =>
      (!agents.size || agents.has(r.agent)) &&
      (!surfaces.size || surfaces.has(r.surface)) &&
      statusMatches(r.status, status) &&
      (!query || `${r.action} ${r.agent} ${r.account ?? ""}`.toLowerCase().includes(query.toLowerCase())),
    [agents, surfaces, status, query],
  );

  const shown = useMemo(() => (frozen ?? feed.rows).filter(matches), [frozen, feed.rows, matches]);
  const total = useMemo(() => feed.rows.filter(matches).length, [feed.rows, matches]);
  const pending = frozen ? total - shown.length : 0;

  // Rows that arrived since the last update get the arrival tint once.
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const previous = seen.current;
    seen.current = new Set(shown.map((r) => r.id));
    if (previous) setFresh(new Set(shown.filter((r) => !previous.has(r.id)).map((r) => r.id)));
  }, [shown]);

  const selectedReq = useMemo(() => (selected ? feed.rows.find((r) => r.id === selected) : undefined), [selected, feed.rows]);

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(params.toString());
      if (value) next.set(key, value);
      else next.delete(key);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  const select = useCallback((id: string | null) => setParam("req", id), [setParam]);

  useEffect(() => {
    if (selectedReq?.status === "403") markGuide("spot");
  }, [selectedReq, markGuide]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [role=dialog], [role=menu]")) return;
      if (event.key === " ") {
        event.preventDefault();
        hold(!paused, scrolled);
      } else if (event.key === "Escape" && selected) {
        select(null);
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "j" || event.key === "k") {
        event.preventDefault();
        const index = shown.findIndex((r) => r.id === selected);
        const step = event.key === "ArrowDown" || event.key === "j" ? 1 : -1;
        const next = shown[Math.max(0, Math.min(shown.length - 1, index + step))];
        if (next) {
          select(next.id);
          list.current?.querySelector(`[data-req="${next.id}"]`)?.scrollIntoView({ block: "nearest" });
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown, selected, select, hold, paused, scrolled]);

  const jumpToTop = () => {
    list.current?.scrollTo({ top: 0 });
    hold(false, false);
  };

  const filtersActive = agents.size || surfaces.size || status !== "any" || query;

  const pauseButton = (
    <button
      type="button"
      onClick={() => hold(!paused, scrolled)}
      className={cn(controlClass, "gap-2")}
      aria-pressed={paused}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", paused ? "bg-fg-muted" : "bg-fg motion-safe:animate-pulse-dot")} />
      <span className="font-medium text-fg">{paused ? live.paused : live.live}</span>
      <span className="hidden items-center gap-1 text-fg-muted sm:flex">
        {paused ? <Play aria-hidden strokeWidth={1.5} /> : <Pause aria-hidden strokeWidth={1.5} />}
        <Kbd className="h-4.5">Space</Kbd>
      </span>
    </button>
  );

  return (
    <DemoPage crumbs={[{ label: live.title }]} actions={pauseButton} bleed>
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b border-hairline px-4 py-2.5 lg:px-6">
            <MultiFilter label={live.filters.agent} options={AGENTS.map((a) => ({ id: a, label: a }))} value={agents} onChange={setAgents} />
            <MultiFilter label={live.filters.surface} options={SURFACES.map((s) => ({ id: s, label: common.surfaces[s] }))} value={surfaces} onChange={setSurfaces} />
            <DropdownMenu>
              <DropdownMenuTrigger className={cn(controlClass, status !== "any" && "border-fg/30 text-fg")}>
                <span className="text-fg-secondary">{live.filters.status}</span>
                <span className="font-mono text-[12px]">{status === "any" ? live.filters.any : live.statusOptions.find((o) => o.id === status)?.label}</span>
                <ChevronDown aria-hidden strokeWidth={1.5} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>{live.filters.status}</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={status}
                  onValueChange={(value) => {
                    setStatus(value as StatusFilter);
                    setParam("status", value === "any" ? null : value);
                  }}
                >
                  <DropdownMenuRadioItem value="any">{live.filters.any}</DropdownMenuRadioItem>
                  <DropdownMenuSeparator />
                  {live.statusOptions.map((option) => (
                    <DropdownMenuRadioItem key={option.id} value={option.id}>
                      {option.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <label className="relative flex h-8 min-w-48 flex-1 items-center sm:max-w-80">
              <span className="sr-only">{live.filters.search}</span>
              <Search aria-hidden strokeWidth={1.5} className="pointer-events-none absolute left-2.5 size-3.5 text-fg-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={live.filters.search}
                className="h-full w-full rounded-control border border-hairline bg-raised pr-2.5 pl-8 font-mono text-[12px] text-fg outline-none transition-colors placeholder:font-sans placeholder:text-[13px] placeholder:text-fg-muted hover:border-hairline-strong focus:border-fg/40"
              />
            </label>
            {filtersActive ? (
              <button
                type="button"
                onClick={() => {
                  setAgents(new Set());
                  setSurfaces(new Set());
                  setStatus("any");
                  setQuery("");
                  setParam("status", null);
                }}
                className="inline-flex h-8 items-center gap-1 rounded-control px-2 text-[12.5px] text-fg-secondary transition-colors hover:bg-fg/5 hover:text-fg"
              >
                <X aria-hidden strokeWidth={1.5} className="size-3.5" />
                {live.filters.clear}
              </button>
            ) : null}
            <span className="ml-auto hidden font-mono text-[11px] whitespace-nowrap text-fg-muted 2xl:block">{live.count(total)}</span>
          </div>

          <div aria-hidden className={cn("hidden h-8 shrink-0 items-center gap-x-3 border-b border-hairline bg-sunken/50 px-4 font-mono text-[11px] text-fg-muted md:grid lg:px-6", GRID)}>
            <span>{live.columns.timeUtc}</span>
            <span>{live.columns.agent}</span>
            <span>{live.columns.conf}</span>
            <span>{live.columns.surface}</span>
            <span>{live.columns.request}</span>
            <span>{live.columns.status}</span>
            <span className="text-right">{live.columns.latency}</span>
            <span className="hidden 2xl:block">{live.columns.account}</span>
          </div>

          <div
            ref={list}
            onScroll={(event) => {
              const away = event.currentTarget.scrollTop > 8;
              if (away !== scrolled) hold(paused, away);
            }}
            className="relative min-h-0 flex-1 overflow-y-auto"
          >
            {pending > 0 ? (
              <div className="pointer-events-none sticky top-2 z-10 flex h-0 justify-center">
                <button
                  type="button"
                  onClick={jumpToTop}
                  className="pointer-events-auto inline-flex h-7 items-center gap-1.5 rounded-full bg-fg px-3 text-[12px] font-medium text-surface shadow-soft motion-safe:animate-menu-in"
                >
                  <ArrowUp aria-hidden strokeWidth={1.5} className="size-3.5" />
                  {live.newRows(pending)}
                </button>
              </div>
            ) : null}
            {shown.length ? (
              <ol aria-label={live.title}>
                {shown.map((req) => (
                  <Row key={req.id} req={req} selected={req.id === selected} fresh={fresh.has(req.id)} onSelect={(id) => select(id === selected ? null : id)} />
                ))}
              </ol>
            ) : (
              <Empty title={live.empty.title}>{live.empty.body}</Empty>
            )}
          </div>
        </div>

        {wide ? (
          <aside aria-label={live.detail.label} className="hidden w-[440px] shrink-0 overflow-y-auto border-l border-hairline xl:block">
            {selectedReq ? (
              <RequestDetail req={selectedReq} onClose={() => select(null)} onSelect={select} />
            ) : (
              <Empty title={live.detail.label} className="h-full justify-center">
                {live.detail.select}
              </Empty>
            )}
          </aside>
        ) : null}
      </div>

      {!wide ? (
        <Dialog open={Boolean(selectedReq)} onOpenChange={(open) => !open && select(null)}>
          <DialogContent
            aria-describedby={undefined}
            className="top-auto bottom-0 left-0 max-h-[88dvh] w-full max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none rounded-t-panel sm:left-auto sm:right-0 sm:top-0 sm:bottom-0 sm:max-h-none sm:w-[440px] sm:rounded-none"
          >
            <DialogTitle className="sr-only">{live.detail.label}</DialogTitle>
            {selectedReq ? <RequestDetail req={selectedReq} onClose={() => select(null)} onSelect={select} /> : null}
          </DialogContent>
        </Dialog>
      ) : null}
    </DemoPage>
  );
}
