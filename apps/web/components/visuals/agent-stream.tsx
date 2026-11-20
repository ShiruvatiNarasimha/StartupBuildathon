"use client";

import { Badge } from "@ledgerline/ui/badge";
import { cn } from "@ledgerline/ui/lib/cn";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ledgerline/ui/tabs";
import { AnimatePresence, m, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { landing, type StreamRow } from "@/content/landing";
import { formatInt, isErrorStatus } from "@/lib/format";
import { dur, ease, staggerDelay, transition } from "@/lib/motion";
import { IllustrativeLabel } from "./illustrative-label";

const { panel } = landing.hero;
const fixtures = panel.rows;
const VISIBLE = panel.visibleRows;
const TICK_MS = 1100;
const FLASH_S = 0.6;

type LiveRow = StreamRow & { id: number; live: boolean };

const toSeconds = (time: string) => {
  const [h = 0, m = 0, s = 0] = time.split(":").map(Number);
  return h * 3600 + m * 60 + s;
};
const toClock = (total: number) =>
  [Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60].map((n) => String(n).padStart(2, "0")).join(":");

// Seconds between each fixture and the one before it, so looped rows keep realistic spacing.
const gaps = fixtures.map((row, i) => (i === 0 ? 5 : toSeconds(row.time) - toSeconds(fixtures[i - 1]?.time ?? row.time)));

/** The newest rows first, as the live stream shows them. */
const initialRows: LiveRow[] = fixtures
  .slice(0, VISIBLE)
  .map((row, i) => ({ ...row, id: i, live: false }))
  .reverse();

const ROW_GRID = "sm:grid-cols-[64px_96px_52px_minmax(0,1fr)_auto]";

function Row({ row }: { row: LiveRow }) {
  const error = isErrorStatus(row.status);
  return (
    <m.li
      layout="position"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0, transition: { duration: dur.base, ease: ease.out } }}
      exit={{ opacity: 0, transition: { duration: dur.micro } }}
      transition={transition.layout}
      className={cn(
        "relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 border-b border-hairline bg-raised px-5 py-2.5 font-mono text-[13px] leading-5 sm:h-11 sm:py-0",
        ROW_GRID,
      )}
    >
      <span className="col-span-2 text-fg-muted sm:col-span-1">
        {row.time}
        <span className="text-fg sm:hidden"> · {row.agent}</span>
        <span className="sm:hidden"> · {row.surface}</span>
      </span>
      <span className="hidden truncate text-fg sm:block">{row.agent}</span>
      <span className="hidden text-fg-muted sm:block">{row.surface}</span>
      <span className="col-start-1 row-start-2 truncate text-fg sm:col-auto sm:row-auto">{row.action}</span>
      <span className="col-start-2 row-start-2 justify-self-end sm:col-auto sm:row-auto">
        <Badge tone={error ? "signal" : "neutral"}>{row.status}</Badge>
      </span>
      {error && row.live ? (
        // A 403 flashes its border once. Opacity only.
        <m.span
          aria-hidden
          className="pointer-events-none absolute inset-0 border border-signal"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: FLASH_S, times: [0, 0.25, 1], ease: "easeOut" }}
        />
      ) : null}
    </m.li>
  );
}

function Funnel() {
  const max = Math.max(...panel.funnel.map((step) => step.value));
  return (
    <div className="flex flex-col gap-5 px-5 pt-5 pb-6">
      <p className="font-mono text-xs text-fg-muted">{panel.funnelTitle}</p>
      <ol className="flex flex-col gap-4">
        {panel.funnel.map((step, i) => (
          <li key={step.label} className="grid grid-cols-[minmax(0,1fr)_56px] items-center gap-x-4 gap-y-1.5">
            <span className="col-span-2 text-sm text-fg-secondary">{step.label}</span>
            <span className="h-5" aria-hidden>
              <m.span
                className={cn(
                  "block h-full origin-left rounded-r-[4px]",
                  step.label === panel.funnelHighlight ? "bg-signal" : "bg-data-grey/70",
                )}
                style={{ width: `${(step.value / max) * 100}%` }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ ...transition.story, delay: staggerDelay(i) }}
              />
            </span>
            <span className="text-right font-mono text-[13px] text-fg tabular-nums">{formatInt(step.value)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function AgentStream() {
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { amount: 0.2 });
  const reduced = useReducedMotion();
  const [tab, setTab] = useState("stream");
  const [pageVisible, setPageVisible] = useState(true);
  const [rows, setRows] = useState(initialRows);
  const [ticking, setTicking] = useState(false);
  // KPI values render statically until the first tick, so they never ship invisible.
  const [hasTicked, setHasTicked] = useState(false);
  const next = useRef(VISIBLE);
  const clock = useRef(toSeconds(fixtures[VISIBLE - 1]?.time ?? "14:02:42"));

  useEffect(() => {
    const update = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  // The only infinite animation on the page. It stops off screen, in background tabs,
  // on the Funnel tab, and for visitors who prefer reduced motion.
  const running = inView && pageVisible && !reduced && tab === "stream";

  useEffect(() => {
    if (!running) return;
    let tickTimer: number | undefined;
    const interval = window.setInterval(() => {
      const index = next.current % fixtures.length;
      const fixture = fixtures[index];
      if (!fixture) return;
      clock.current += gaps[index] ?? 5;
      const row: LiveRow = { ...fixture, time: toClock(clock.current), id: next.current, live: true };
      next.current += 1;
      setRows((current) => [row, ...current].slice(0, VISIBLE));
      if (isErrorStatus(fixture.status)) {
        setTicking(true);
        setHasTicked(true);
        window.clearTimeout(tickTimer);
        tickTimer = window.setTimeout(() => setTicking(false), 700);
      }
    }, TICK_MS);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(tickTimer);
    };
  }, [running]);

  return (
    <div
      ref={root}
      data-surface="ink"
      data-paused={running ? undefined : ""}
      role="group"
      aria-label={panel.ariaLabel}
      className="group/stream overflow-hidden rounded-panel border border-hairline bg-raised text-fg-body"
    >
      <Tabs value={tab} onValueChange={setTab} className="gap-0">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-hairline px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="size-1.5 animate-pulse-dot rounded-full bg-signal group-data-paused/stream:[animation-play-state:paused] motion-reduce:animate-none"
            />
            <span className="text-sm font-medium text-fg">{panel.title}</span>
            <IllustrativeLabel className="ml-1" />
          </div>
          <TabsList variant="segmented" aria-label={panel.title}>
            <TabsTrigger value="stream">{panel.tabs.stream}</TabsTrigger>
            <TabsTrigger value="funnel">{panel.tabs.funnel}</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="stream" className="rounded-none">
          <div
            aria-hidden
            className={cn(
              "hidden h-9 items-center gap-x-3 border-b border-hairline px-5 font-mono text-[11px] tracking-[0.08em] text-fg-muted uppercase sm:grid",
              ROW_GRID,
            )}
          >
            <span>{panel.columns.time}</span>
            <span>{panel.columns.agent}</span>
            <span>{panel.columns.surface}</span>
            <span>{panel.columns.action}</span>
            <span>{panel.columns.status}</span>
          </div>
          <ol aria-label={panel.title} className="relative">
            <AnimatePresence initial={false} mode="popLayout">
              {rows.map((row) => (
                <Row key={row.id} row={row} />
              ))}
            </AnimatePresence>
          </ol>
        </TabsContent>

        <TabsContent value="funnel" className="rounded-none">
          <Funnel />
        </TabsContent>
      </Tabs>

      <dl className="grid grid-cols-3 divide-x divide-hairline border-t border-hairline">
        {panel.kpis.map((kpi) => {
          const value = ticking && "tickValue" in kpi ? kpi.tickValue : kpi.value;
          return (
            <div key={kpi.label} className="flex flex-col gap-1 px-5 py-4">
              <dt className="font-mono text-[11px] leading-4 text-fg-muted">{kpi.label}</dt>
              <dd className="overflow-hidden font-display text-lg leading-6 font-semibold text-fg sm:text-xl">
                <m.span
                  key={value}
                  className="inline-block"
                  initial={hasTicked ? { opacity: 0, y: -6 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={transition.micro}
                >
                  {value}
                </m.span>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
