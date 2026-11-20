"use client";

import { Badge } from "@ledgerline/ui/badge";
import { cn } from "@ledgerline/ui/lib/cn";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { landing, type StreamRow } from "@/content/landing";
import { isErrorStatus } from "@/lib/format";
import { streamMotion } from "@/lib/motion";
import { useLivePlayback, useSlotEntry } from "@/lib/use-live";

const { stream } = landing.hero.app;
const fixtures = stream.rows;
const VISIBLE = stream.visibleRows;

// Rows are h-10 (2.5rem); the viewport shows exactly VISIBLE of them and never changes height.
const VIEWPORT_STYLE = { height: `calc(${VISIBLE} * 2.5rem)` } satisfies CSSProperties;
const LIST_STYLE = { "--live-slide": `${streamMotion.slide}s`, "--tint-dur": `${streamMotion.tint}s` } as CSSProperties;
const GRID = "grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[72px_104px_64px_minmax(0,1fr)_56px]";

type LiveRow = StreamRow & { id: number; fresh: boolean };

const toSeconds = (time: string) => {
  const [h = 0, m = 0, s = 0] = time.split(":").map(Number);
  return h * 3600 + m * 60 + s;
};
const toClock = (total: number) =>
  [Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60].map((n) => String(n).padStart(2, "0")).join(":");

// Seconds between each fixture and the one before it, so looped rows keep realistic spacing.
const gaps = fixtures.map((row, i) => (i === 0 ? 5 : toSeconds(row.time) - toSeconds(fixtures[i - 1]?.time ?? row.time)));

/** The wait before fixture `index` arrives: its real gap, scaled and clamped. Bursts stay bursts. */
const delayFor = (index: number) =>
  Math.min(Math.max((gaps[index] ?? 5) * streamMotion.msPerSecond, streamMotion.minGapMs), streamMotion.maxGapMs);

/** The newest rows first, as the live stream shows them. Identical on server and client. */
const initialRows: LiveRow[] = fixtures
  .slice(0, VISIBLE)
  .map((row, i) => ({ ...row, id: i, fresh: false }))
  .reverse();

/**
 * One request. Rows sit absolutely in slots and move only by transform, so an arrival never
 * changes layout: zero layout shift, and every step of the glide runs on the compositor.
 */
function Row({ row, slot }: { row: LiveRow; slot: number }) {
  const error = isErrorStatus(row.status);
  return (
    <li
      // Above the viewport (arriving) or below it (leaving): clipped, so not announced either.
      aria-hidden={slot < 0 || slot >= VISIBLE || undefined}
      style={{ transform: `translateY(${slot * 100}%)` }}
      className={cn(
        "live-row absolute inset-x-0 top-0 grid h-10 items-center gap-x-3 border-t border-hairline px-4 font-mono text-[12px] leading-4 sm:px-5",
        GRID,
      )}
    >
      {row.fresh ? (
        // Arrival tint: fades once, opacity only. Red ink only when the request failed.
        <span aria-hidden className={cn("live-arrive pointer-events-none absolute inset-0", error ? "bg-mark/8" : "bg-fg/5")} />
      ) : null}
      <span className="relative hidden text-fg-muted tabular-nums sm:block">{row.time}</span>
      <span className="relative hidden truncate text-fg sm:block">{row.agent}</span>
      <span className="relative hidden text-fg-muted sm:block">{row.surface}</span>
      <span className="relative truncate text-fg-body">
        <span className="text-fg sm:hidden">{row.agent} </span>
        {row.action}
      </span>
      <span className="relative justify-self-end">
        <Badge tone={error ? "signal" : "neutral"}>{row.status}</Badge>
      </span>
    </li>
  );
}

/**
 * The page's only looping animation, built like a production log tail:
 * - a fixed-height viewport and absolutely slotted rows, so nothing around it ever moves;
 * - each arrival is one synchronized glide: every row steps down a slot on the compositor;
 * - arrivals keep the real gaps between requests, so a retry lands right behind its failure;
 * - paused off screen, in background tabs, while a mouse hovers it, and for reduced motion.
 * The server renders the first rows; the client markup is identical, so hydration is invisible.
 */
export function LiveStream() {
  const root = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState(initialRows);
  const { running, paused, hoverProps } = useLivePlayback(root);
  const { entering, enter } = useSlotEntry();
  const next = useRef(VISIBLE);
  const clock = useRef(toSeconds(fixtures[VISIBLE - 1]?.time ?? "14:02:37"));

  useEffect(() => {
    if (!running) return;
    let timer = 0;
    const schedule = () => {
      const index = next.current % fixtures.length;
      timer = window.setTimeout(() => {
        const fixture = fixtures[index];
        if (!fixture) return;
        clock.current += gaps[index] ?? 5;
        const row: LiveRow = { ...fixture, time: toClock(clock.current), id: next.current, fresh: true };
        next.current += 1;
        // One extra row stays mounted below the viewport so it can glide out under the clip.
        setRows((current) => [row, ...current].slice(0, VISIBLE + 1));
        enter(row.id);
        schedule();
      }, delayFor(index));
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [running, enter]);

  // While a row is entering, every row renders one slot up: old rows hold still, the new one waits above.
  const offset = entering ? 1 : 0;

  return (
    <div ref={root} data-running={running || undefined} {...hoverProps} className="group/stream">
      <div className="flex h-10 items-center justify-between px-4 sm:px-5">
        <p className="flex items-center gap-2 text-[13px] font-medium text-fg">
          <span
            aria-hidden
            className={cn(
              "size-1.5 rounded-full transition-colors duration-(--dur-base)",
              paused ? "bg-fg-muted" : "bg-fg",
              "group-data-running/stream:animate-pulse-dot motion-reduce:animate-none",
            )}
          />
          <span className="min-w-[6ch]">{paused ? stream.paused : stream.title}</span>
        </p>
        <span className="font-mono text-[11px] text-fg-muted">{stream.timezone}</span>
      </div>
      <div aria-hidden className={cn("hidden h-8 items-center gap-x-3 border-t border-hairline bg-sunken/60 px-5 font-mono text-[11px] text-fg-muted sm:grid", GRID)}>
        <span>{stream.columns.time}</span>
        <span>{stream.columns.agent}</span>
        <span>{stream.columns.surface}</span>
        <span>{stream.columns.action}</span>
        <span className="justify-self-end">{stream.columns.status}</span>
      </div>
      {/* Fixed height, clipped: arrivals glide in from under the column header and the oldest
          row glides out under a short fade. */}
      <div style={VIEWPORT_STYLE} className="relative overflow-hidden mask-[linear-gradient(to_bottom,black_calc(100%-0.875rem),transparent)]">
        <ol aria-label={stream.title} style={LIST_STYLE} className="relative h-full">
          {rows.map((row, i) => (
            <Row key={row.id} row={row} slot={i - offset} />
          ))}
        </ol>
      </div>
    </div>
  );
}
