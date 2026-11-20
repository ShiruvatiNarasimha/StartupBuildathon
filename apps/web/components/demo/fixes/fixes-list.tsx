"use client";

import { SegmentedToggle } from "@ledgerline/ui/segmented-toggle";
import { cn } from "@ledgerline/ui/lib/cn";
import { Check, GitMerge, GitPullRequest, GitPullRequestClosed } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { demoCopy } from "@/content/demo/copy";
import { liftFor } from "@/lib/demo/fixes";
import { useDemo, useFixList } from "@/lib/demo/store";
import { formatAgo } from "@/lib/demo/time";
import { DemoPage, PageTitle } from "../ui/page";
import { Panel } from "../ui/panel";
import { Empty } from "../ui/primitives";

const { fixes: copy } = demoCopy;
type Filter = "open" | "merged" | "closed" | "all";

const ICONS = { open: GitPullRequest, merged: GitMerge, closed: GitPullRequestClosed, draft: GitPullRequest };

export function FixesList() {
  const list = useFixList();
  const { fixed, now } = useDemo();
  const [filter, setFilter] = useState<Filter>("all");
  const counts = { open: 0, merged: 0, closed: 0, all: list.length };
  for (const fix of list) if (fix.status in counts) counts[fix.status as "open" | "merged" | "closed"]++;
  const shown = filter === "all" ? list : list.filter((fix) => fix.status === filter);
  const options = (["all", "open", "merged", "closed"] as Filter[]).map((id) => ({ value: id, label: `${copy.filters[id]} ${counts[id]}` }));

  return (
    <DemoPage crumbs={[{ label: copy.title }]}>
      <PageTitle title={copy.title} sub={copy.sub}>
        <SegmentedToggle label={copy.filterLabel} value={filter} onValueChange={setFilter} options={options} />
      </PageTitle>

      <Panel>
        {shown.length === 0 ? (
          <Empty title={copy.empty[filter]} />
        ) : (
          <ul>
            {shown.map((fix) => {
              const Icon = ICONS[fix.status];
              const lift = liftFor(fix, fixed);
              const pts = lift.after - lift.before;
              const when =
                fix.status === "merged"
                  ? copy.mergedAgo(formatAgo(fix.closedAt ?? fix.openedAt, now()))
                  : fix.status === "closed"
                    ? copy.closedAgo(formatAgo(fix.closedAt ?? fix.openedAt, now()))
                    : copy.opened(formatAgo(fix.openedAt, now()));
              return (
                <li key={fix.number}>
                  <Link
                    href={`/demo/fixes/${fix.number}`}
                    className="group grid grid-cols-[20px_minmax(0,1fr)] gap-x-3 gap-y-1 border-b border-hairline px-4 py-3.5 transition-colors last:border-b-0 hover:bg-sunken/35 sm:grid-cols-[20px_minmax(0,1fr)_auto] sm:px-5"
                  >
                    <Icon
                      aria-label={copy.status[fix.status as "open" | "merged" | "closed"]}
                      strokeWidth={1.5}
                      className={cn("mt-0.5 size-4", fix.status === "open" ? "text-fg" : "text-fg-muted")}
                    />
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="text-[13.5px] font-medium text-fg group-hover:underline group-hover:decoration-fg/25 group-hover:underline-offset-4">{fix.title}</span>
                      <span className="font-mono text-[11.5px] text-fg-muted">
                        {fix.repo} #{fix.number} · {when}
                      </span>
                    </span>
                    <span className="col-start-2 flex items-center gap-4 font-mono text-[12px] sm:col-start-3 sm:justify-end">
                      <span className="flex items-center gap-1.5 text-fg-secondary">
                        <Check aria-hidden strokeWidth={2} className="size-3.5 text-fg" />
                        {copy.labPassed}
                      </span>
                      <span className={cn("w-20 text-right tabular-nums", pts > 0 ? "text-fg" : "text-fg-muted")}>{copy.lift(pts)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </DemoPage>
  );
}
