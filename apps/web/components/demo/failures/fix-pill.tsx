"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { GitMerge, GitPullRequest } from "lucide-react";
import Link from "next/link";
import { demoCopy } from "@/content/demo/copy";
import { useFixStatus } from "@/lib/demo/store";

const { failures } = demoCopy;

/** A cluster's fix, as a status: ready to merge, merged, or not written yet. */
export function FixPill({ number, className }: { number: string; className?: string }) {
  const fix = useFixStatus(number);
  if (!fix.exists) {
    return <span className={cn("inline-flex h-6 items-center rounded-[6px] px-2 text-[12px] text-fg-muted", className)}>{failures.status.none}</span>;
  }
  const merged = fix.status === "merged";
  const Icon = merged ? GitMerge : GitPullRequest;
  return (
    <Link
      href={`/demo/fixes/${number}`}
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-[6px] border px-2 text-[12px] whitespace-nowrap transition-colors duration-(--dur-micro)",
        merged ? "border-hairline text-fg-secondary hover:border-hairline-strong hover:text-fg" : "border-fg/60 text-fg hover:border-fg",
        className,
      )}
    >
      <Icon aria-hidden strokeWidth={1.5} className="size-3.5" />
      {merged ? failures.status.fixed(number) : failures.status.ready(number)}
    </Link>
  );
}
