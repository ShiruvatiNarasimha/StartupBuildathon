"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { landing } from "@/content/landing";
import { reveal } from "@/lib/motion";
import { useInViewOnce, useMotionEnhanced } from "@/lib/use-in-view-once";
import { IllustrativeLabel } from "./illustrative-label";
import { LabGrid } from "./lab-grid";
import { CaptureVisual } from "./story/capture";
import { ClustersVisual } from "./story/clusters";
import { FixVisual } from "./story/fix";
import { IdentifyVisual } from "./story/identify";
import { JourneyVisual } from "./story/journey";
import type { VisualState } from "./story/shared";

const { how } = landing;
type Step = (typeof how.steps)[number];

const VISUALS: Record<Step["key"], ComponentType<{ state: VisualState }>> = {
  capture: CaptureVisual,
  identify: IdentifyVisual,
  journey: JourneyVisual,
  lab: LabGrid,
  diagnose: ClustersVisual,
  fix: FixVisual,
};

/**
 * One How-it-works visual in its panel frame. The panel speaks its point through aria-label.
 * In the sticky story, `storyActive` drives it. Stacked, it plays once on entering view.
 * With reduced motion it always shows its final state.
 */
function StoryPanel({ step, storyActive }: { step: Step; storyActive?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const stage = useInViewOnce(ref, 0.35);
  const Visual = VISUALS[step.key];

  let state: VisualState = stage === "armed" ? "off" : "on";
  if (storyActive !== undefined) state = storyActive ? "on" : "off";
  if (reduced) state = "on";

  return (
    <div
      ref={ref}
      role="img"
      aria-label={step.visualLabel}
      className="flex flex-col gap-6 rounded-panel border border-hairline bg-raised p-5 sm:p-8"
    >
      <div className="flex items-center justify-between font-mono text-xs text-fg-muted">
        <span>
          {step.n} · {step.title}
        </span>
        <IllustrativeLabel />
      </div>
      <div className="flex min-h-60 items-center">
        <Visual state={state} />
      </div>
    </div>
  );
}

// Sticky story (js:motion-safe:xl:*) from 1280px when scripts run and motion is welcome.
// Below that, or with reduced motion, every step stacks with its own visual.
export function HowStory() {
  const enhanced = useMotionEnhanced("(min-width: 1280px)");
  // -1 until the first step reaches the middle of the viewport.
  const [active, setActive] = useState(-1);
  const steps = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    if (!enhanced) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      // A one-pixel line across the middle of the viewport: the step on it is active.
      { rootMargin: "-50% 0px -50% 0px" },
    );
    steps.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [enhanced]);

  const shown = Math.max(active, 0);

  return (
    <div className="grid gap-x-6 js:motion-safe:xl:grid-cols-12">
      <ol className="relative flex flex-col gap-20 lg:gap-28 js:motion-safe:xl:col-span-5 js:motion-safe:xl:gap-0">
        {/* Progress rail */}
        <span aria-hidden className="absolute top-0 bottom-0 left-1.25 hidden w-px bg-line js:motion-safe:xl:block" />
        {how.steps.map((step, i) => (
          <li
            key={step.key}
            ref={(el) => {
              steps.current[i] = el;
            }}
            data-index={i}
            data-active={i === shown ? "" : undefined}
            className="group/step relative grid items-center gap-x-6 gap-y-8 lg:grid-cols-12 js:motion-safe:xl:flex js:motion-safe:xl:min-h-[70vh] js:motion-safe:xl:pl-10"
          >
            <span
              aria-hidden
              className="absolute left-0 hidden size-2.75 rounded-full border-2 border-line-strong bg-paper transition-colors duration-(--dur-base) group-data-active/step:border-signal group-data-active/step:bg-signal js:motion-safe:xl:block"
            />
            <div
              {...reveal(0)}
              className="lg:col-span-5 lg:pr-8"
            >
              <div className="flex flex-col gap-4 transition-opacity duration-(--dur-base) ease-out js:motion-safe:xl:opacity-40 js:motion-safe:xl:group-data-active/step:opacity-100">
                <span className="font-mono text-sm text-accent">{step.n}</span>
                <h3 className="type-h3 text-fg">{step.title}</h3>
                <p className="type-body max-w-[46ch] text-fg-secondary">{step.body}</p>
              </div>
            </div>
            <div {...reveal(1)} className="lg:col-span-7 js:motion-safe:xl:hidden">
              <StoryPanel step={step} />
            </div>
          </li>
        ))}
      </ol>

      <div className="hidden js:motion-safe:xl:col-span-7 js:motion-safe:xl:block">
        <div className="sticky top-0 flex h-screen items-center">
          {/* Built only where the sticky story runs; elsewhere it would be hidden weight to hydrate. */}
          {enhanced ? (
            <div className="grid w-full">
              {how.steps.map((step, i) => (
                <div
                  key={step.key}
                  aria-hidden={i === shown ? undefined : true}
                  className={cn(
                    "transition-opacity duration-(--dur-base) ease-out [grid-area:1/1]",
                    i === shown ? "opacity-100" : "pointer-events-none opacity-0",
                  )}
                >
                  <StoryPanel step={step} storyActive={i === active} />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
