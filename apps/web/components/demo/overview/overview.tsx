"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ledgerline/ui/dropdown-menu";
import { ArrowRight, CalendarDays, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { demoCopy } from "@/content/demo/copy";
import type { Range } from "@/lib/demo/metrics";
import { LiveTicker } from "../live/live-ticker";
import { DemoPage, PageTitle } from "../ui/page";
import { Panel, PanelHeader } from "../ui/panel";
import { controlClass } from "../ui/primitives";
import { AgentsTable } from "./agents-table";
import { LabCard } from "./lab-card";
import { MetricsPanel } from "./metrics-panel";

const { overview, common } = demoCopy;

function RangeMenu({ range, onChange }: { range: Range; onChange: (range: Range) => void }) {
  const current = overview.range.options.find((o) => o.id === range);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={controlClass} aria-label={overview.range.label}>
        <CalendarDays aria-hidden strokeWidth={1.5} />
        {current?.label}
        <ChevronDown aria-hidden strokeWidth={1.5} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>{overview.range.label}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={range} onValueChange={(value) => onChange(value as Range)}>
          {overview.range.options.map((option) => (
            <DropdownMenuRadioItem key={option.id} value={option.id} disabled={"disabled" in option && option.disabled}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <p className="px-2 py-1.5 text-[12px] leading-4 text-fg-muted">{overview.range.note}</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Overview() {
  const [range, setRange] = useState<Range>("30d");
  return (
    <DemoPage crumbs={[{ label: overview.title }]}>
      <PageTitle title={overview.title} sub={overview.sub}>
        <RangeMenu range={range} onChange={setRange} />
      </PageTitle>

      <div className="flex flex-col gap-4">
        <MetricsPanel range={range} />

        <div className="grid gap-4 xl:grid-cols-12">
          <div className="min-w-0 xl:col-span-8">
            <AgentsTable range={range} />
          </div>
          <div className="min-w-0 xl:col-span-4">
            <LabCard />
          </div>
        </div>

        <Panel aria-labelledby="live-title">
          <PanelHeader
            id="live-title"
            title={
              <span className="flex items-center gap-2">
                <span aria-hidden className="size-1.5 rounded-full bg-fg motion-safe:animate-pulse-dot" />
                {overview.live.title}
              </span>
            }
            sub={common.timesUtc}
          >
            <Link href="/demo/live" className="group inline-flex items-center gap-1 text-[12px] font-medium text-fg">
              {overview.live.open}
              <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 transition-transform duration-(--dur-micro) group-hover:translate-x-0.5" />
            </Link>
          </PanelHeader>
          <LiveTicker count={6} />
        </Panel>
      </div>
    </DemoPage>
  );
}
