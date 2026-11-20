"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { SegmentedToggle } from "@ledgerline/ui/segmented-toggle";
import { m } from "motion/react";
import { useState } from "react";
import { landing } from "@/content/landing";
import { dur, ease } from "@/lib/motion";
import { AnimatedNumber } from "../../motion/animated-number";
import { FigureCaption } from "../figure-caption";

const { visual } = landing.how.chapters.revenue;
const agents = Object.keys(visual.series);
const options = agents.map((agent) => ({ value: agent, label: agent }));
const highlightIndex = visual.steps.indexOf(visual.highlight);
const SWITCH = { duration: dur.base + 0.1, ease: ease.out };

/** Docs read → paid, split by agent. The drop at "first working call" is the story. */
export function AgentFunnel() {
  const [agent, setAgent] = useState<string>(visual.all);
  const values = visual.series[agent] ?? visual.series[visual.all] ?? [];
  const top = values[0] ?? 1;
  const keys = values[highlightIndex - 1] ?? 1;
  const calls = values[highlightIndex] ?? 0;
  const conversion = Math.round((calls / keys) * 100);

  return (
    <figure aria-label={visual.ariaLabel} className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-panel border border-hairline bg-raised">
        <div className="flex flex-col gap-4 border-b border-hairline p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-0.5">
            <p className="text-[14px] font-medium text-fg">{visual.title}</p>
            <p className="text-[12px] text-fg-secondary">{visual.subtitle}</p>
          </div>
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <SegmentedToggle label={visual.filterLabel} value={agent} onValueChange={setAgent} options={options} />
          </div>
        </div>

        <ol className="flex flex-col gap-1 p-4 sm:p-5">
          {visual.steps.map((step, i) => {
            const value = values[i] ?? 0;
            const highlight = i === highlightIndex;
            return (
              <li
                key={step}
                className="grid grid-cols-[minmax(0,1fr)_64px] items-center gap-x-4 gap-y-1.5 py-1.5 sm:grid-cols-[156px_minmax(0,1fr)_72px]"
              >
                <span className={cn("col-span-2 text-[13px] sm:col-span-1", highlight ? "font-medium text-fg" : "text-fg-body")}>{step}</span>
                <span aria-hidden className="relative h-5 overflow-hidden rounded-[4px] bg-sunken">
                  <m.span
                    className={cn("absolute inset-y-0 left-0 w-full origin-left rounded-[4px]", highlight ? "bg-mark" : "bg-fg/70")}
                    initial={false}
                    animate={{ scaleX: value / top }}
                    transition={SWITCH}
                  />
                </span>
                <span className="text-right font-mono text-[13px] text-fg tabular-nums">
                  <AnimatedNumber value={value} mode="follow" duration={SWITCH.duration} />
                </span>
                {highlight ? (
                  <span className="col-span-2 font-mono text-[11px] text-accent sm:col-start-2">
                    <AnimatedNumber value={conversion} suffix="%" mode="follow" duration={SWITCH.duration} /> {visual.conversionLabel}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>

        <div className="flex items-center justify-between gap-4 border-t border-hairline px-4 py-3.5 sm:px-5">
          <span className="text-[13px] text-fg-secondary">{visual.revenue.label}</span>
          <span className="font-display text-[22px] leading-none font-semibold tracking-[-0.015em] text-fg tabular-nums font-stretch-92%">
            <AnimatedNumber
              value={visual.revenue.values[agent] ?? 0}
              decimals={1}
              prefix={visual.revenue.prefix}
              suffix={visual.revenue.suffix}
              mode="follow"
              duration={SWITCH.duration}
            />
          </span>
        </div>
      </div>
      <FigureCaption demoHref={visual.demoHref} />
    </figure>
  );
}
