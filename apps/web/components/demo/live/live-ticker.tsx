"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { demoCopy } from "@/content/demo/copy";
import type { Req } from "@/lib/demo/live";
import { streamMotion } from "@/lib/motion";
import { useFeed } from "@/lib/demo/store";
import { formatClock } from "@/lib/demo/time";
import { StatusBadge } from "../ui/primitives";

const { live } = demoCopy;
const GRID = "grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[76px_104px_64px_minmax(0,1fr)_56px]";
const LIST_STYLE = { "--live-slide": `${streamMotion.slide}s`, "--tint-dur": `${streamMotion.tint}s` } as CSSProperties;

/**
 * The newest requests in a fixed-height window, built like the landing page's stream: rows sit
 * in slots and move by transform only, so an arrival never shifts the page. It holds still
 * under the mouse, so a row can be clicked.
 */
export function LiveTicker({ count = 6 }: { count?: number }) {
  const feed = useFeed();
  const [held, setHeld] = useState<readonly Req[] | null>(null);
  const rows = held ?? feed.rows;
  const [offset, setOffset] = useState(0);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const newest = useRef(rows[0]?.id);

  useEffect(() => {
    const previous = newest.current;
    newest.current = rows[0]?.id;
    if (!previous || previous === rows[0]?.id) return;
    const arrived = rows.findIndex((row) => row.id === previous);
    if (arrived <= 0) return;
    // New rows wait one slot up, then every row steps down together on the next frames.
    setOffset(arrived);
    setFresh(new Set(rows.slice(0, arrived).map((row) => row.id)));
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setOffset(0));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [rows]);

  const visible = rows.slice(0, count + 1);

  return (
    <div onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(feed.rows)} onPointerLeave={() => setHeld(null)}>
      <div aria-hidden className={cn("hidden h-8 items-center gap-x-3 border-b border-hairline bg-sunken/50 px-4 font-mono text-[11px] text-fg-muted sm:grid sm:px-5", GRID)}>
        <span>{live.columns.time}</span>
        <span>{live.columns.agent}</span>
        <span>{live.columns.surface}</span>
        <span>{live.columns.request}</span>
        <span className="justify-self-end">{live.columns.status}</span>
      </div>
      <div className="relative overflow-hidden" style={{ height: `calc(${count} * 2.5rem)` }}>
        <ol aria-label={live.title} style={LIST_STYLE} className="relative h-full">
          {visible.map((row, i) => {
            const slot = i - offset;
            return (
              <li
                key={row.id}
                aria-hidden={slot < 0 || slot >= count || undefined}
                style={{ transform: `translateY(${slot * 100}%)` }}
                className="live-row absolute inset-x-0 top-0 h-10"
              >
                <Link
                  href={`/demo/live?req=${row.id}`}
                  tabIndex={slot < 0 || slot >= count ? -1 : undefined}
                  className={cn("relative grid h-full items-center gap-x-3 border-b border-hairline px-4 font-mono text-[12px] transition-colors hover:bg-sunken/50 sm:px-5", GRID)}
                >
                  {fresh.has(row.id) ? <span aria-hidden className={cn("live-arrive pointer-events-none absolute inset-0", row.status.startsWith("4") || row.status === "error" ? "bg-mark/8" : "bg-fg/5")} /> : null}
                  <span className="relative hidden text-fg-muted tabular-nums sm:block">{formatClock(row.t)}</span>
                  <span className="relative hidden truncate text-fg sm:block">{row.agent}</span>
                  <span className="relative hidden text-fg-muted sm:block">{row.surface}</span>
                  <span className="relative truncate text-fg-body">
                    <span className="text-fg sm:hidden">{row.agent} </span>
                    {row.action}
                  </span>
                  <span className="relative justify-self-end">
                    <StatusBadge status={row.status} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
