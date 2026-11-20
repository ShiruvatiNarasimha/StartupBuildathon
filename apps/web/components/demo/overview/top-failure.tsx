"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { ArrowRight, GitMerge, GitPullRequest } from "lucide-react";
import Link from "next/link";
import { demoCopy } from "@/content/demo/copy";
import { clusterCopy } from "@/content/demo/failures";
import { money } from "@/lib/demo/format";
import { CLUSTER_BASE, mrrAtRisk } from "@/lib/demo/model";
import { useDemo, useFixStatus } from "@/lib/demo/store";

const { overview, common } = demoCopy;
const topShare = Math.max(...CLUSTER_BASE.map((c) => c.pct));

/** The biggest open failure, what it costs, and whether a fix is waiting. */
export function TopFailure() {
  const { fixed } = useDemo();
  const open = CLUSTER_BASE.filter((c) => !fixed.has(c.id));
  const top = open[0];
  const fixNumber = top ? clusterCopy[top.id].fix : "";
  const fix = useFixStatus(fixNumber);

  return (
    <div className="flex h-full flex-col gap-4 p-4 sm:p-5">
      <p className="flex items-center gap-2 text-[13px] font-medium text-fg">
        <span aria-hidden className={cn("size-1.5 rounded-full", top ? "bg-mark" : "bg-fg-muted")} />
        {fixed.size ? overview.failure.openLabel : overview.failure.label}
      </p>

      {top ? (
        <Link href={`/demo/failures/${top.id}`} className="group flex flex-col gap-1.5 rounded-[6px]">
          <span className="font-display text-[22px] leading-tight font-semibold tracking-[-0.015em] text-fg font-stretch-92% group-hover:underline group-hover:decoration-fg/25 group-hover:underline-offset-4">
            {top.label}
          </span>
          <span className="text-[13px] text-fg-secondary">{overview.failure.share(top.pct)}</span>
          <span className="font-mono text-[12px] text-fg-body">{clusterCopy[top.id].endpoint}</span>
          <span className="text-[12.5px] text-accent">{overview.failure.risk(money(mrrAtRisk(top.id)))}</span>
        </Link>
      ) : (
        <p className="text-[13px] text-fg-secondary">{overview.failure.allFixed}</p>
      )}

      <div className="flex flex-col gap-2.5 border-t border-hairline pt-3.5">
        <p className="text-[12px] text-fg-secondary">{overview.failure.breakdown}</p>
        <ul className="flex flex-col gap-2">
          {CLUSTER_BASE.map((cluster) => {
            const done = fixed.has(cluster.id);
            const isTop = cluster.id === top?.id;
            return (
              <li key={cluster.id}>
                <Link href={`/demo/failures/${cluster.id}`} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-[4px]">
                  <span className={cn("truncate text-[12px] group-hover:text-fg", done ? "text-fg-muted line-through decoration-fg-muted/50" : "text-fg-body")}>
                    {cluster.label}
                  </span>
                  <span className="text-right font-mono text-[11px] text-fg tabular-nums">{done ? common.fixed : `${cluster.pct}%`}</span>
                  <span aria-hidden className="col-span-2 h-1 rounded-full bg-sunken">
                    <span
                      className={cn("block h-full rounded-full transition-[width] duration-(--dur-base)", isTop ? "bg-mark" : "bg-data-grey", done && "opacity-40")}
                      style={{ width: `${(cluster.pct / topShare) * 100}%` }}
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {top ? (
        <Link
          href={fix.exists ? `/demo/fixes/${fixNumber}` : `/demo/failures/${top.id}`}
          className="group mt-auto flex items-center gap-2 border-t border-hairline pt-3 text-[12px] text-fg-secondary transition-colors hover:text-fg"
        >
          {fix.status === "merged" ? (
            <GitMerge aria-hidden strokeWidth={1.5} className="size-3.5 text-fg" />
          ) : (
            <GitPullRequest aria-hidden strokeWidth={1.5} className="size-3.5 text-fg" />
          )}
          <span className="flex-1">
            {fix.status === "open" ? overview.failure.ready(fixNumber) : fix.status === "merged" ? overview.failure.merged(fixNumber) : overview.failure.none}
          </span>
          <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 transition-transform duration-(--dur-micro) group-hover:translate-x-0.5" />
        </Link>
      ) : null}
    </div>
  );
}
