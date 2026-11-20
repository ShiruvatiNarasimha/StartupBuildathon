import { BrandMark } from "@ledgerline/ui/brand-mark";
import { cn } from "@ledgerline/ui/lib/cn";
import {
  Activity,
  ArrowUpRight,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronsUpDown,
  FlaskConical,
  Funnel,
  Gauge,
  GitPullRequest,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { landing } from "@/content/landing";
import { HydrateOnVisible } from "../../hydrate-on-visible";
import { TrafficChart } from "./traffic-chart";

// Code-split, still server-rendered: the first rows paint with the HTML.
const LiveStream = dynamic(() => import("./live-stream").then((mod) => mod.LiveStream));

const { app } = landing.hero;
const { common } = landing;
// The same clusters the lab chapter shows, so the two never disagree.
const { clusters } = landing.how.chapters.lab.visual;
const topShare = Math.max(...clusters.map((cluster) => cluster.pct));

const ICONS: Record<string, LucideIcon> = {
  Overview: Gauge,
  "Live stream": Activity,
  Funnel,
  Accounts: Building2,
  "Lab runs": FlaskConical,
  Failures: TriangleAlert,
  Fixes: GitPullRequest,
};

/** Each item opens the same page in the demo workspace. */
function SidebarItem({ label }: { label: string }) {
  const Icon = ICONS[label] ?? Gauge;
  const active = label === app.sidebar.active;
  const count = app.sidebar.counts[label];
  return (
    <li>
      <Link
        href={app.demo.pages[label] ?? app.demo.href}
        className={cn(
          "flex h-8 items-center gap-2.5 rounded-[6px] px-2 text-[13px] transition-colors duration-(--dur-micro)",
          active ? "bg-sunken font-medium text-fg" : "text-fg-secondary hover:bg-fg/[0.04] hover:text-fg",
        )}
      >
        <Icon aria-hidden strokeWidth={1.5} className="size-4 shrink-0" />
        <span className="flex-1">{label}</span>
        {count ? <span className="font-mono text-[11px] text-fg-muted tabular-nums">{count}</span> : null}
      </Link>
    </li>
  );
}

function Sidebar() {
  return (
    <div className="hidden flex-col gap-5 border-r border-hairline p-3 lg:flex">
      <div className="flex h-9 items-center gap-2.5 rounded-[6px] border border-hairline bg-raised px-2.5">
        <BrandMark className="h-3 text-fg" />
        <span className="flex-1 text-[13px] font-medium text-fg">{app.workspace}</span>
        <ChevronsUpDown aria-hidden strokeWidth={1.5} className="size-3.5 text-fg-muted" />
      </div>
      <ul className="flex flex-col gap-0.5">
        {app.sidebar.primary.map((label) => (
          <SidebarItem key={label} label={label} />
        ))}
      </ul>
      <div className="flex flex-col gap-1.5">
        <p className="px-2 font-mono text-[11px] text-fg-muted">{app.sidebar.labTitle}</p>
        <ul className="flex flex-col gap-0.5">
          {app.sidebar.lab.map((label) => (
            <SidebarItem key={label} label={label} />
          ))}
        </ul>
      </div>
    </div>
  );
}

function TopBar() {
  return (
    <div className="flex h-11 items-center justify-between gap-4 border-b border-hairline px-4 sm:px-5">
      <p className="flex min-w-0 items-center gap-2 text-[13px] whitespace-nowrap">
        <span className="font-medium text-fg lg:hidden">{app.workspace}</span>
        {app.path.map((part, i) => {
          const last = i === app.path.length - 1;
          return (
            // On phones the path collapses to "Postbox / Overview".
            <span key={part} className={cn("items-center gap-2", last ? "flex" : "hidden sm:flex")}>
              <span aria-hidden className={cn("text-fg-muted", i === 0 && "lg:hidden")}>
                /
              </span>
              <span className={last ? "font-medium text-fg" : "text-fg-secondary"}>{part}</span>
            </span>
          );
        })}
      </p>
      <div className="flex items-center gap-3">
        {/* Kept small, like an environment tag in a real app, and visible at every size. */}
        <span className="font-mono text-[11px] whitespace-nowrap text-fg-muted">{common.illustrative}</span>
        <span className="hidden h-7 items-center gap-1.5 rounded-[6px] border border-hairline bg-raised px-2 text-[12px] whitespace-nowrap text-fg-secondary sm:flex">
          <CalendarDays aria-hidden strokeWidth={1.5} className="size-3.5" />
          {app.range}
          <ChevronDown aria-hidden strokeWidth={1.5} className="size-3.5" />
        </span>
        <Link
          href={app.demo.href}
          className="hidden h-7 items-center gap-1 rounded-[6px] bg-fg px-2.5 text-[12px] font-medium whitespace-nowrap text-surface transition-colors duration-(--dur-micro) hover:bg-[color-mix(in_oklab,var(--fg),var(--surface)_16%)] lg:flex"
        >
          {app.demo.label}
          <ArrowUpRight aria-hidden strokeWidth={1.5} className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}

function Kpis() {
  return (
    <dl className="grid grid-cols-2 border-b border-hairline md:grid-cols-4">
      {app.kpis.map((kpi, i) => (
        <div
          key={kpi.label}
          className={cn(
            "flex flex-col gap-1.5 px-4 py-4 sm:px-5",
            i % 2 === 1 && "border-l border-hairline",
            i >= 2 && "border-t border-hairline md:border-t-0",
            i === 2 && "md:border-l",
          )}
        >
          <dt className="text-[12px] text-fg-secondary">{kpi.label}</dt>
          <dd className="flex items-baseline gap-2">
            <span className="font-display text-[26px] leading-none font-semibold tracking-[-0.02em] text-fg tabular-nums font-stretch-92%">
              {kpi.value}
            </span>
            <span className={cn("font-mono text-[11px] tabular-nums", kpi.tone === "down" ? "text-accent" : "text-fg-muted")}>
              {kpi.delta}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function TopFailure() {
  const { failure } = app;
  return (
    <div className="flex h-full flex-col gap-4 p-4 sm:p-5">
      <p className="flex items-center gap-2 text-[13px] font-medium text-fg">
        <span aria-hidden className="size-1.5 rounded-full bg-mark" />
        {failure.label}
      </p>
      <div className="flex flex-col gap-1.5">
        <p className="font-display text-[22px] leading-tight font-semibold tracking-[-0.015em] text-fg font-stretch-92%">{failure.title}</p>
        <p className="text-[13px] text-fg-secondary">{failure.detail}</p>
      </div>
      <p className="font-mono text-[12px] text-fg-body">{failure.endpoint}</p>
      <div className="flex flex-col gap-2.5 border-t border-hairline pt-3.5">
        <p className="text-[12px] text-fg-secondary">{failure.breakdownTitle}</p>
        <ul className="flex flex-col gap-2">
          {clusters.map((cluster, i) => (
            <li key={cluster.label} className="grid grid-cols-[minmax(0,1fr)_32px] items-center gap-x-3 gap-y-1">
              <span className="truncate text-[12px] text-fg-body">{cluster.label}</span>
              <span className="text-right font-mono text-[11px] text-fg tabular-nums">{cluster.pct}%</span>
              <span aria-hidden className="col-span-2 h-1 rounded-full bg-sunken">
                <span
                  className={cn("block h-full rounded-full", i === 0 ? "bg-mark" : "bg-data-grey")}
                  style={{ width: `${(cluster.pct / topShare) * 100}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-auto flex items-center gap-2 border-t border-hairline pt-3 text-[12px] text-fg-secondary">
        <GitPullRequest aria-hidden strokeWidth={1.5} className="size-3.5 text-fg" />
        {failure.action}
      </p>
    </div>
  );
}

/** The hero's product shot: an Opusgen dashboard for a fictional email API, built in HTML. */
export function AppWindow() {
  return (
    <figure aria-label={app.ariaLabel} data-surface="paper">
      <div className="grid overflow-hidden rounded-panel border border-hairline-strong/70 bg-raised text-fg-body shadow-window lg:grid-cols-[208px_minmax(0,1fr)]">
        <Sidebar />
        <div className="min-w-0">
          <TopBar />
          <Kpis />
          <div className="grid border-b border-hairline md:grid-cols-[minmax(0,1fr)_260px]">
            <div className="h-64 p-4 sm:p-5 md:h-auto md:min-h-72">
              <TrafficChart />
            </div>
            <div className="border-t border-hairline md:border-t-0 md:border-l">
              <TopFailure />
            </div>
          </div>
          {/* The live rows start once the browser is idle; until then the server rows show. */}
          <HydrateOnVisible when="idle" deferRender={false}>
            <LiveStream />
          </HydrateOnVisible>
        </div>
      </div>
    </figure>
  );
}
