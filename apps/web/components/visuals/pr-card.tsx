"use client";

import { Check, GitPullRequest } from "lucide-react";
import { landing } from "@/content/landing";
import { storyVars } from "@/lib/motion";
import { useStoryState } from "@/lib/use-story-state";
import { AnimatedNumber } from "../motion/animated-number";
import { FigureCaption } from "./figure-caption";

const { visual } = landing.how.chapters.fix;
const { pr } = visual;
const LIFT_DELAY = 0.5;

/** A fix pull request, and the lab rerun on its preview that proves the lift. */
export function FixPullRequest() {
  const [ref, state] = useStoryState<HTMLDivElement>(0.35);
  return (
    <figure ref={ref} data-visual={state} aria-label={visual.ariaLabel} className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-panel border border-hairline bg-raised">
        <div className="flex flex-col gap-1.5 border-b border-hairline p-4 sm:p-5">
          <p className="flex items-center gap-2 font-mono text-[11px] text-fg-muted">
            <GitPullRequest aria-hidden strokeWidth={1.5} className="size-3.5 text-fg" />
            {pr.repo} {pr.number}
          </p>
          <p className="text-[15px] font-medium text-fg">{pr.title}</p>
          <p className="font-mono text-[11px] text-fg-muted">{pr.author}</p>
        </div>

        {/* The diff. Removed lines carry red ink; added lines stay neutral. */}
        <div className="border-b border-hairline font-mono text-[12px] leading-5">
          <p className="border-b border-hairline bg-sunken/60 px-4 py-2 text-[11px] text-fg-secondary sm:px-5">{pr.file}</p>
          <div className="grid grid-cols-[36px_14px_minmax(0,1fr)] bg-mark/6 py-1.5 pr-4">
            <span className="text-right text-fg-muted tabular-nums">{pr.line}</span>
            <span aria-hidden className="text-center text-accent">
              −
            </span>
            <span className="wrap-break-word text-fg-body">{pr.removed}</span>
          </div>
          <div className="grid grid-cols-[36px_14px_minmax(0,1fr)] bg-fg/4 py-1.5 pr-4">
            <span className="text-right text-fg-muted tabular-nums">{pr.line}</span>
            <span aria-hidden className="text-center text-fg">
              +
            </span>
            <span className="wrap-break-word text-fg">{pr.added}</span>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-4 sm:p-5">
          <p className="flex items-center gap-2 text-[13px]">
            <span className="grid size-4.5 place-items-center rounded-full bg-fg text-surface">
              <Check aria-hidden strokeWidth={2.5} className="size-3" />
            </span>
            <span className="font-medium text-fg">{visual.check.name}</span>
            <span className="text-fg-secondary">· {visual.check.detail}</span>
            <span className="ml-auto font-mono text-[11px] text-fg-secondary">{visual.check.status}</span>
          </p>

          <div className="flex flex-col gap-2.5">
            <p className="flex items-baseline justify-between text-[12px]">
              <span className="text-fg-secondary">{visual.metric}</span>
              <span className="font-mono text-fg tabular-nums">
                <AnimatedNumber value={visual.after - visual.before} prefix="+" suffix=" pts" mode={state} delay={LIFT_DELAY} from={0} />
              </span>
            </p>
            {[
              { label: visual.beforeLabel, value: visual.before, strong: false },
              { label: visual.afterLabel, value: visual.after, strong: true },
            ].map((bar) => (
              <div key={bar.label} className="grid grid-cols-[56px_minmax(0,1fr)_40px] items-center gap-3">
                <span className="font-mono text-[11px] text-fg-muted">{bar.label}</span>
                <span aria-hidden className="relative h-5 overflow-hidden rounded-[4px] bg-sunken">
                  <span
                    data-story={bar.strong ? "grow-x" : undefined}
                    style={{ ...(bar.strong ? storyVars(LIFT_DELAY, { from: visual.before / visual.after }) : {}), width: `${bar.value}%` }}
                    className={bar.strong ? "absolute inset-y-0 left-0 origin-left rounded-[4px] bg-fg" : "absolute inset-y-0 left-0 rounded-[4px] bg-fg/25"}
                  />
                </span>
                <span className="text-right font-mono text-[12px] text-fg tabular-nums">
                  {bar.strong ? <AnimatedNumber value={bar.value} from={visual.before} suffix="%" mode={state} delay={LIFT_DELAY} /> : `${bar.value}%`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <FigureCaption demoHref={visual.demoHref} />
    </figure>
  );
}
