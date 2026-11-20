import { landing } from "@/content/landing";
import { dur } from "@/lib/motion";
import { AnimatedNumber } from "../../motion/animated-number";
import { PRCard } from "../pr-card";
import { story, type VisualState } from "./shared";

const { metric, before, after } = landing.how.visuals.fix;
const LIFT_DELAY = 0.55;

export function FixVisual({ state }: { state: VisualState }) {
  return (
    <div data-visual={state} className="flex w-full flex-col gap-6">
      <div data-story="rise" style={story(0, { dur: dur.base })}>
        <PRCard />
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between font-mono text-xs">
          <span className="text-fg-secondary">{metric}</span>
          <span className="text-fg tabular-nums">
            <span className="text-fg-muted">{before}% →</span>{" "}
            <AnimatedNumber value={after} from={before} suffix="%" mode={state} delay={LIFT_DELAY} />
          </span>
        </div>
        <div className="relative h-6">
          {/* The lab rerun lifts the success rate from before to after. */}
          <span
            data-story="grow-x"
            style={{ ...story(LIFT_DELAY, { extra: { "--story-from": before / after } }), width: `${after}%` }}
            className="absolute inset-y-0 left-0 origin-left rounded-r-[4px] bg-signal"
          />
          <span aria-hidden className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: `${before}%` }} />
        </div>
      </div>
    </div>
  );
}
