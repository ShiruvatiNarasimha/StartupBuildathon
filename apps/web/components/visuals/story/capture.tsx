"use client";

import { useRef } from "react";
import { landing } from "@/content/landing";
import { dur } from "@/lib/motion";
import { useElementSize } from "@/lib/use-element-size";
import { story, type VisualState } from "./shared";

const { sources, stream } = landing.how.visuals.capture;

// Chips are 32px tall with 12px gaps; their centers in px from the top of the column.
const CHIP = 32;
const GAP = 12;
const COLUMN = sources.length * CHIP + (sources.length - 1) * GAP;
const centers = sources.map((_, i) => i * (CHIP + GAP) + CHIP / 2);
const pulseDelay = (i: number) => 0.1 + i * 0.08;

export function CaptureVisual({ state }: { state: VisualState }) {
  const lane = useRef<HTMLDivElement>(null);
  const size = useElementSize(lane);
  const width = size?.width ?? 100;

  const path = (y: number) => `M0 ${y} C ${width * 0.55} ${y}, ${width * 0.45} ${COLUMN / 2}, ${width} ${COLUMN / 2}`;

  return (
    <div data-visual={state} className="grid w-full grid-cols-[auto_minmax(32px,1fr)_auto] items-center">
      <ul className="flex flex-col gap-3">
        {sources.map((source) => (
          <li
            key={source}
            className="flex h-8 items-center rounded-full border border-hairline-strong bg-paper px-3 font-mono text-xs whitespace-nowrap text-fg"
          >
            {source}
          </li>
        ))}
      </ul>
      {/* Drawn in real pixels once measured, so pulses travel at an even pace. */}
      <div ref={lane} className="relative self-stretch">
        <svg
          viewBox={`0 0 ${width} ${COLUMN}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
          aria-hidden
        >
          {centers.map((y, i) => (
            <g key={y}>
              <path d={path(y)} fill="none" className="stroke-line-strong" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
              {size ? (
                // A short dash that travels from each surface into the stream.
                <path
                  d={path(y)}
                  data-story="pulse"
                  style={story(pulseDelay(i), { ease: "in-out" })}
                  fill="none"
                  className="stroke-signal"
                  strokeWidth={2}
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray="10 100"
                />
              ) : null}
            </g>
          ))}
        </svg>
      </div>
      <div className="relative flex items-center gap-2 rounded-control bg-ink px-3.5 py-3 font-mono text-xs whitespace-nowrap text-paper">
        <span aria-hidden className="size-1.5 rounded-full bg-signal" />
        {stream}
        {/* The stream lights up as the pulses land. */}
        <span
          aria-hidden
          data-story="flash"
          style={story(pulseDelay(sources.length - 1) + dur.story * 0.8)}
          className="pointer-events-none absolute -inset-px rounded-control border border-signal opacity-0"
        />
      </div>
    </div>
  );
}
