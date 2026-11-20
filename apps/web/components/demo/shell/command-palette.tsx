"use client";

import { Dialog, DialogContent, DialogTitle } from "@ledgerline/ui/dialog";
import { cn } from "@ledgerline/ui/lib/cn";
import { ArrowUpRight, Building2, FlaskConical, GitPullRequest, Play, RotateCcw, Search, TriangleAlert, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { demoCopy } from "@/content/demo/copy";
import { ACCOUNTS } from "@/lib/demo/accounts";
import { RUNS } from "@/lib/demo/lab";
import { CLUSTER_BASE } from "@/lib/demo/model";
import { useDemo, useFixList } from "@/lib/demo/store";
import { Kbd } from "../ui/primitives";
import { NAV_ICONS } from "./nav-icons";
import { useShell } from "./shell-context";

const { palette, nav, common } = demoCopy;

type Item = {
  id: string;
  group: keyof typeof palette.groups;
  label: string;
  hint?: string;
  icon: LucideIcon;
  /** Matched against the query, lowercased. */
  keywords: string;
  run: () => void;
};

const PAGES = [...nav.main, ...nav.lab, ...nav.footer];
const MAX_PER_GROUP = 6;

/** ⌘K / Ctrl K from anywhere in the demo: jump to any page, account, run, cluster or fix. */
export function CommandPalette() {
  const { paletteOpen, setPaletteOpen } = useShell();
  const router = useRouter();
  const { startRun, reset, extraRuns } = useDemo();
  const fixList = useFixList();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(!paletteOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, setPaletteOpen]);

  const close = () => setPaletteOpen(false);
  const go = (href: string) => () => {
    close();
    router.push(href);
  };

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    const match = (item: Item) => !q || item.keywords.includes(q);
    const pages: Item[] = PAGES.map((page) => ({
      id: `page-${page.href}`,
      group: "pages",
      label: page.label,
      icon: NAV_ICONS[page.icon] ?? Search,
      keywords: page.label.toLowerCase(),
      run: go(page.href),
    }));
    const clusters: Item[] = CLUSTER_BASE.map((cluster) => ({
      id: `cluster-${cluster.id}`,
      group: "clusters",
      label: cluster.label,
      hint: `${cluster.pct}%`,
      icon: TriangleAlert,
      keywords: `${cluster.label} ${cluster.cause}`.toLowerCase(),
      run: go(`/demo/failures/${cluster.id}`),
    }));
    const fixes: Item[] = fixList.map((fix) => ({
      id: `fix-${fix.number}`,
      group: "fixes",
      label: palette.fix(fix.number, fix.title),
      hint: fix.status,
      icon: GitPullRequest,
      keywords: `#${fix.number} ${fix.number} ${fix.title} ${fix.repo}`.toLowerCase(),
      run: go(`/demo/fixes/${fix.number}`),
    }));
    const runs: Item[] = [...extraRuns, ...RUNS].map((run) => ({
      id: `run-${run.id}`,
      group: "runs",
      label: palette.run(run.id),
      icon: FlaskConical,
      keywords: `run ${run.id}`,
      run: go(`/demo/lab/${run.id}`),
    }));
    // Accounts only once the visitor types: 1,860 of them would bury everything else.
    const accounts: Item[] = q
      ? ACCOUNTS.filter((a) => a.name.includes(q) || a.id.includes(q))
          .slice(0, MAX_PER_GROUP)
          .map((a) => ({
            id: `acct-${a.id}`,
            group: "accounts",
            label: a.name,
            hint: a.id,
            icon: Building2,
            keywords: `${a.name} ${a.id}`,
            run: go(`/demo/accounts/${a.id}`),
          }))
      : [];
    const actions: Item[] = [
      {
        id: "action-run",
        group: "actions",
        label: palette.actions.runLab,
        icon: Play,
        keywords: "run lab now start nightly",
        run: () => {
          const id = startRun();
          go(`/demo/lab/${id}`)();
        },
      },
      { id: "action-report", group: "actions", label: palette.actions.report, icon: ArrowUpRight, keywords: "get free agent report signup", run: go("/#get-report") },
      { id: "action-site", group: "actions", label: palette.actions.site, icon: ArrowUpRight, keywords: "back site home opusgen", run: go("/") },
      {
        id: "action-reset",
        group: "actions",
        label: palette.actions.reset,
        icon: RotateCcw,
        keywords: "reset demo restart",
        run: () => {
          close();
          reset();
        },
      },
    ];
    const groups = [pages, accounts, clusters, fixes, runs, actions].map((group) => group.filter(match).slice(0, q ? MAX_PER_GROUP : group === runs ? 3 : 8));
    return groups.flat();
    // `go` and `close` only close over stable setters and the router.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, fixList, extraRuns, startRun, reset]);

  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (items.length ? (i + delta + items.length) % items.length : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      items[active]?.run();
    }
  };

  return (
    <Dialog
      open={paletteOpen}
      onOpenChange={(open) => {
        setPaletteOpen(open);
        if (!open) setQuery("");
      }}
    >
      <DialogContent position="top" aria-describedby={undefined} className="w-[min(calc(100vw-2rem),36rem)] overflow-hidden p-0">
        <DialogTitle className="sr-only">{palette.label}</DialogTitle>
        <div className="flex h-12 items-center gap-2.5 border-b border-hairline px-4">
          <Search aria-hidden strokeWidth={1.5} className="size-4 text-fg-muted" />
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder={palette.placeholder}
            role="combobox"
            aria-expanded
            aria-controls="palette-list"
            aria-activedescendant={items[active] ? `palette-${items[active].id}` : undefined}
            className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-fg outline-none placeholder:text-fg-muted"
          />
          <Kbd>esc</Kbd>
        </div>
        <div ref={list} id="palette-list" role="listbox" aria-label={palette.label} className="max-h-[min(60vh,26rem)] overflow-y-auto p-1.5">
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-[13px] text-fg-secondary">{palette.empty(query)}</p>
          ) : (
            items.map((item, index) => {
              const heading = index === 0 || items[index - 1]?.group !== item.group ? palette.groups[item.group] : null;
              const Icon = item.icon;
              return (
                <div key={item.id}>
                  {heading ? <p className="px-2.5 pt-2.5 pb-1 font-mono text-[11px] text-fg-muted">{heading}</p> : null}
                  <div
                    id={`palette-${item.id}`}
                    role="option"
                    aria-selected={index === active}
                    data-index={index}
                    onPointerMove={() => setActive(index)}
                    onClick={item.run}
                    className={cn(
                      "flex h-9 cursor-default items-center gap-2.5 rounded-[6px] px-2.5 text-[13px]",
                      index === active ? "bg-fg/6 text-fg" : "text-fg-body",
                    )}
                  >
                    <Icon aria-hidden strokeWidth={1.5} className="size-4 shrink-0 text-fg-muted" />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.hint ? <span className="font-mono text-[11px] text-fg-muted">{item.hint}</span> : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
        <div className="flex h-9 items-center gap-4 border-t border-hairline bg-sunken/50 px-4 font-mono text-[11px] text-fg-muted">
          <span className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            {palette.hints.move}
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>↵</Kbd>
            {palette.hints.open}
          </span>
          <span className="ml-auto">{common.illustrative}</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
