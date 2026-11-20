import { Badge } from "@ledgerline/ui/badge";
import { landing } from "@/content/landing";
import { dur } from "@/lib/motion";
import { AnimatedNumber } from "../../motion/animated-number";
import { story, type VisualState } from "./shared";

const { row, fields, confidenceLabel, confidence } = landing.how.visuals.identify;
const METER_DELAY = 0.55;

export function IdentifyVisual({ state }: { state: VisualState }) {
  return (
    <div data-visual={state} className="flex w-full flex-col">
      <div className="flex items-center gap-3 rounded-control border border-hairline bg-paper px-4 py-2.5 font-mono text-[13px]">
        <span className="hidden text-fg-muted sm:inline">{row.time}</span>
        <span className="text-fg">{row.agent}</span>
        <span className="min-w-0 flex-1 truncate text-fg-secondary">{row.action}</span>
        <Badge>{row.status}</Badge>
      </div>
      <span aria-hidden data-story="grow-y" style={story(0.1, { dur: 0.25 })} className="ml-8 h-6 w-px origin-top bg-line-strong" />
      {/* The row expands into an identity card. */}
      <div
        data-story="drop"
        style={story(0.3, { dur: dur.base })}
        className="origin-top rounded-card border border-hairline-strong bg-card p-5"
      >
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
          {fields.map((field) => (
            <div key={field.label} className="flex flex-col gap-1">
              <dt className="font-mono text-[11px] text-fg-muted">{field.label}</dt>
              <dd className="font-mono text-sm text-fg">{field.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex items-center gap-4 border-t border-hairline pt-4">
          <span className="font-mono text-[11px] text-fg-muted">{confidenceLabel}</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
            <span
              data-story="grow-x"
              style={{ ...story(METER_DELAY), width: `${confidence * 100}%` }}
              className="block h-full origin-left rounded-full bg-ink"
            />
          </span>
          <AnimatedNumber
            value={confidence}
            decimals={2}
            mode={state}
            delay={METER_DELAY}
            className="font-mono text-sm text-fg tabular-nums"
          />
        </div>
      </div>
    </div>
  );
}
