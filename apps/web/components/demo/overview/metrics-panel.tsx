"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { useState } from "react";
import { demoCopy } from "@/content/demo/copy";
import { money, pct } from "@/lib/demo/format";
import { chartFor, kpis, type MetricId, type Range } from "@/lib/demo/metrics";
import { HERO } from "@/lib/demo/model";
import { useDemo } from "@/lib/demo/store";
import { LineChart, type ChartAnnotation } from "../ui/line-chart";
import { Panel } from "../ui/panel";
import { Delta } from "../ui/primitives";
import { Sparkline } from "../ui/sparkline";
import { TopFailure } from "./top-failure";

const { overview } = demoCopy;
const CODEX_DAY = 21;
const TODAY = 29;

function axisFor(metric: MetricId, values: readonly number[]) {
  if (metric === "sessions") return { min: 0, max: 9, ticks: [0, 3, 6, 9], format: (v: number) => `${v.toFixed(1)}k`, tick: (v: number) => `${v}k` };
  if (metric === "mrr") return { min: 30_000, max: 40_000, ticks: [30_000, 32_500, 35_000, 37_500, 40_000], format: money, tick: money };
  const lo = Math.max(0, Math.floor(Math.min(...values) * 10) / 10 - 0.1);
  const hi = Math.min(1, Math.ceil(Math.max(...values) * 10) / 10 + 0.1);
  const step = hi - lo > 0.45 ? 0.2 : 0.1;
  const ticks: number[] = [];
  for (let t = lo; t <= hi + 1e-9; t += step) ticks.push(Math.round(t * 100) / 100);
  return { min: lo, max: hi, ticks, format: (v: number) => pct(v), tick: (v: number) => pct(v) };
}

/** KPIs that double as chart tabs, the chart, and the top failure: the hero's window, working. */
export function MetricsPanel({ range }: { range: Range }) {
  const [metric, setMetric] = useState<MetricId>("sessions");
  const { state } = useDemo();
  const tiles = kpis(range);
  const chart = chartFor(metric, range, overview.legend);
  const axis = axisFor(metric, chart.series.flatMap((s) => s.values));
  const selected = tiles.find((t) => t.id === metric);
  const merged = state.fixes["214"]?.status === "merged";

  const annotations: ChartAnnotation[] = [];
  if (metric === "sessions") annotations.push({ index: HERO.chart.crossDay - chart.from, label: overview.annotations.cross, tone: "grey" });
  if (metric === "fwc") annotations.push({ index: CODEX_DAY - chart.from, label: overview.annotations.codex, tone: "grey" });
  if (metric === "fwc" && merged) annotations.push({ index: TODAY - chart.from, label: overview.annotations.merged("214"), tone: "ink" });

  return (
    <Panel aria-label={overview.title}>
      <div role="tablist" aria-label={overview.metricTabs} className="grid grid-cols-2 border-b border-hairline xl:grid-cols-4">
        {tiles.map((tile, i) => {
          const active = tile.id === metric;
          return (
            <button
              key={tile.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="overview-chart"
              onClick={() => setMetric(tile.id)}
              className={cn(
                "group relative flex min-w-0 items-end justify-between gap-3 px-4 py-4 text-left transition-colors duration-(--dur-micro) sm:px-5",
                i % 2 === 1 && "border-l border-hairline",
                i >= 2 && "border-t border-hairline xl:border-t-0",
                i === 2 && "xl:border-l",
                active ? "bg-sunken/45" : "hover:bg-sunken/30",
              )}
            >
              <span className="flex min-w-0 flex-col gap-1.5">
                <span className={cn("truncate text-[12px]", active ? "text-fg" : "text-fg-secondary")}>{tile.label}</span>
                <span className="flex items-baseline gap-2">
                  <span className="font-display text-[24px] leading-none font-semibold tracking-[-0.02em] text-fg tabular-nums font-stretch-92% sm:text-[26px]">
                    {tile.value}
                  </span>
                  <Delta bad={tile.tone === "down"}>{tile.delta}</Delta>
                </span>
                <span className="truncate text-[11px] text-fg-muted">{overview.versus[range]}</span>
              </span>
              <Sparkline values={tile.spark} tone={tile.tone === "down" ? "red" : "ink"} className="mb-1 hidden shrink-0 sm:block" />
              <span aria-hidden className={cn("absolute inset-x-0 bottom-0 h-0.5 bg-fg transition-opacity duration-(--dur-base)", active ? "opacity-100" : "opacity-0")} />
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_288px]">
        <div id="overview-chart" role="tabpanel" className="flex h-80 flex-col gap-4 p-4 sm:p-5 lg:h-[22rem]">
          <div className="flex items-center justify-between gap-4">
            <p className="text-[13px] font-medium text-fg">{overview.charts[metric]}</p>
            <ul className="flex items-center gap-4 font-mono text-[11px] text-fg-secondary">
              {[...chart.series].reverse().map((s) => (
                <li key={s.id} className="flex items-center gap-1.5">
                  <span aria-hidden className={cn("h-0.5 w-3 rounded-full", s.tone === "ink" ? "bg-fg" : "bg-data-grey")} />
                  {s.label}
                </li>
              ))}
            </ul>
          </div>
          <LineChart
            key={`${metric}-${range}`}
            series={chart.series}
            labels={chart.labels}
            format={axis.format}
            formatTick={axis.tick}
            min={axis.min}
            max={axis.max}
            ticks={axis.ticks}
            annotations={annotations}
            ariaLabel={`${overview.charts[metric]}, ${chart.labels[0]} to ${chart.labels[chart.labels.length - 1]}. ${selected?.label}: ${selected?.value} (${selected?.delta}).`}
          />
        </div>
        <div className="border-t border-hairline lg:border-t-0 lg:border-l">
          <TopFailure />
        </div>
      </div>
    </Panel>
  );
}
