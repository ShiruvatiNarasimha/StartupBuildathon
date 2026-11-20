"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { landing, type IdentifyLine } from "@/content/landing";
import { terminalMotion } from "@/lib/motion";
import { useLivePlayback, useSlotEntry } from "@/lib/use-live";

const { terminal } = landing.agents;
const { common } = landing;
const fixtures = terminal.lines;
const VISIBLE = terminal.visibleLines;

// Lines are h-6 (1.5rem); the viewport shows exactly VISIBLE of them and never changes height.
const VIEWPORT_STYLE = { height: `calc(${VISIBLE} * 1.5rem)` } satisfies CSSProperties;
const LIST_STYLE = { "--live-slide": `${terminalMotion.slide}s`, "--tint-dur": `${terminalMotion.tint}s` } as CSSProperties;

type LiveLine = IdentifyLine & { id: number; fresh: boolean };

/** "14:02:11.204" ⇄ milliseconds since midnight. */
const toMs = (time: string) => {
  const [hms = "0:0:0", ms = "0"] = time.split(".");
  const [h = 0, m = 0, s = 0] = hms.split(":").map(Number);
  return ((h * 60 + m) * 60 + s) * 1000 + Number(ms);
};
const toTime = (total: number) => {
  const ms = total % 1000;
  const s = Math.floor(total / 1000);
  const clock = [Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
  return `${clock}.${String(ms).padStart(3, "0")}`;
};

// Gaps between consecutive log lines, so looped lines keep the log's own rhythm.
const gaps = fixtures.map((line, i) => (i === 0 ? 1500 : toMs(line.time) - toMs(fixtures[i - 1]?.time ?? line.time)));
const delayFor = (index: number) =>
  Math.min(Math.max(((gaps[index] ?? 1500) / 1000) * terminalMotion.msPerSecond, terminalMotion.minGapMs), terminalMotion.maxGapMs);

/** Oldest first: a tail prints at the bottom. Identical on server and client. */
const initialLines: LiveLine[] = fixtures.slice(0, VISIBLE).map((line, i) => ({ ...line, id: i, fresh: false }));

function Key({ children }: { children: string }) {
  return <span className="text-fg-muted">{children}</span>;
}

/** One logfmt line. Columns are fixed in ch, so the log reads as aligned as a real terminal. */
function Line({ line, slot }: { line: LiveLine; slot: number }) {
  const strong = Number(line.conf) >= 0.9;
  return (
    <li
      aria-hidden={slot < 0 || slot >= VISIBLE || undefined}
      style={{ transform: `translateY(${slot * 100}%)` }}
      className="live-row absolute inset-x-0 top-0 flex h-6 items-center gap-x-4 px-4 font-mono text-[12px] whitespace-nowrap sm:px-5"
    >
      {line.fresh ? <span aria-hidden className="live-arrive pointer-events-none absolute inset-0 bg-fg/6" /> : null}
      <span className="relative shrink-0 text-fg-muted tabular-nums">
        <span className="sm:hidden">{line.time.slice(0, 8)}</span>
        <span className="hidden sm:inline">{line.time}</span>
      </span>
      <span className="relative w-[19ch] shrink-0">
        <Key>agent=</Key>
        <span className="text-fg">{line.agent}</span>
      </span>
      <span className="relative hidden w-[19ch] shrink-0 md:inline">
        <Key>via=</Key>
        <span className="text-fg-body">{line.via}</span>
      </span>
      <span className="relative shrink-0">
        <Key>conf=</Key>
        <span className={cn("tabular-nums", strong ? "text-fg" : "text-fg-secondary")}>{line.conf}</span>
      </span>
      <span className="relative hidden min-w-0 truncate text-fg-secondary sm:inline">{line.request}</span>
    </li>
  );
}

/**
 * A terminal tailing the identification log: one line per request, each naming the agent, how it
 * was recognized and how sure we are. Same mechanics as the dashboard stream (fixed viewport,
 * transform-only slots, paused off screen, in background tabs, under a mouse and for reduced
 * motion), but new lines print at the bottom, the way `tail` does.
 */
export function IdentifyTerminal() {
  const root = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState(initialLines);
  const { running, paused, hoverProps } = useLivePlayback(root);
  const { entering, enter } = useSlotEntry();
  const next = useRef(VISIBLE);
  const clock = useRef(toMs(fixtures[VISIBLE - 1]?.time ?? "14:02:18.447"));

  useEffect(() => {
    if (!running) return;
    let timer = 0;
    const schedule = () => {
      const index = next.current % fixtures.length;
      timer = window.setTimeout(() => {
        const fixture = fixtures[index];
        if (!fixture) return;
        clock.current += gaps[index] ?? 1500;
        const line: LiveLine = { ...fixture, time: toTime(clock.current), id: next.current, fresh: true };
        next.current += 1;
        // One extra line stays mounted above the viewport so it can scroll out under the fade.
        setLines((current) => [...current, line].slice(-(VISIBLE + 1)));
        enter(line.id);
        schedule();
      }, delayFor(index));
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [running, enter]);

  // Newest at the bottom. While a line is entering, every line renders one slot down: old lines
  // hold still and the new one waits just below the viewport, then all step up together.
  const base = lines.length - VISIBLE - (entering ? 1 : 0);

  return (
    <figure
      ref={root}
      aria-label={terminal.ariaLabel}
      data-surface="ink"
      data-running={running || undefined}
      {...hoverProps}
      className="group/term overflow-hidden rounded-panel border border-hairline bg-surface text-fg-body"
    >
      <div className="flex h-10 items-center justify-between gap-4 border-b border-hairline px-4 sm:px-5">
        <p className="flex items-center gap-2 font-mono text-[12px] text-fg">
          <span
            aria-hidden
            className={cn(
              "size-1.5 rounded-full transition-colors duration-(--dur-base)",
              paused ? "bg-fg-muted" : "bg-fg",
              "group-data-running/term:animate-pulse-dot motion-reduce:animate-none",
            )}
          />
          {terminal.title}
          {paused ? <span className="text-fg-muted">· {landing.hero.app.stream.paused.toLowerCase()}</span> : null}
        </p>
        <span className="font-mono text-[11px] text-fg-muted">{common.illustrative}</span>
      </div>
      <div className="pt-3 pb-1">
        {/* Older lines fade as they scroll off the top, the way a tail keeps moving. */}
        <div style={VIEWPORT_STYLE} className="relative overflow-hidden mask-[linear-gradient(to_bottom,transparent,black_1.25rem)]">
          <ul style={LIST_STYLE} className="relative h-full">
            {lines.map((line, i) => (
              <Line key={line.id} line={line} slot={i - base} />
            ))}
          </ul>
        </div>
        <div aria-hidden className="flex h-6 items-center px-4 sm:px-5">
          <span className="live-caret inline-block h-3.5 w-[7px] bg-fg/80" />
        </div>
      </div>
    </figure>
  );
}
