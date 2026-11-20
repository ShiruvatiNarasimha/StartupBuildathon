import { Badge } from "@ledgerline/ui/badge";
import { cn } from "@ledgerline/ui/lib/cn";
import { Check } from "lucide-react";
import { landing } from "@/content/landing";
import { FigureCaption } from "../figure-caption";

const { visual } = landing.how.chapters.identify;

/** Evidence on the left, the verdict on the right: how one request gets its agent label. */
export function RequestInspector() {
  const { request } = visual;
  return (
    <figure aria-label={visual.ariaLabel} className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-panel border border-hairline bg-raised">
        <div className="flex h-11 items-center gap-3 border-b border-hairline px-4 font-mono text-[12px] sm:px-5">
          <span className="text-fg-muted tabular-nums">{request.time}</span>
          <span className="font-medium text-fg">{request.method}</span>
          <span className="min-w-0 flex-1 truncate text-fg-body">{request.path}</span>
          <Badge>{request.status}</Badge>
        </div>

        <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]">
          <div className="flex flex-col gap-3 p-4 sm:p-5">
            <p className="text-[12px] text-fg-secondary">{visual.signalsTitle}</p>
            <ul className="flex flex-col">
              {visual.signals.map((signal) => (
                <li key={signal.label} className="flex items-center justify-between gap-4 border-t border-hairline py-2.5 text-[13px]">
                  <span className="text-fg-body">{signal.label}</span>
                  <span className={cn("flex items-center gap-1.5 font-mono text-[12px]", "strong" in signal ? "text-fg" : "text-fg-secondary")}>
                    {"strong" in signal ? <Check aria-hidden strokeWidth={2} className="size-3.5" /> : null}
                    {signal.value}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-4 border-t border-hairline bg-sunken/60 p-4 sm:p-5 md:border-t-0 md:border-l">
            <p className="text-[12px] text-fg-secondary">{visual.verdictTitle}</p>
            <p className="font-mono text-[20px] leading-none text-fg">{visual.verdict[0]?.value}</p>
            <dl className="grid grid-cols-3 gap-3">
              {visual.verdict.slice(1).map((item) => (
                <div key={item.label} className="flex flex-col gap-0.5">
                  <dt className="text-[11px] text-fg-muted">{item.label}</dt>
                  <dd className="truncate font-mono text-[12px] text-fg">{item.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-auto flex flex-col gap-2 border-t border-hairline pt-3.5">
              <div className="flex items-baseline justify-between text-[12px]">
                <span className="text-fg-secondary">{visual.confidenceLabel}</span>
                <span className="font-mono text-fg tabular-nums">{visual.confidence.toFixed(2)}</span>
              </div>
              <span aria-hidden className="relative block h-1.5 overflow-hidden rounded-full bg-hairline">
                <span className="absolute inset-y-0 left-0 rounded-full bg-fg" style={{ width: `${visual.confidence * 100}%` }} />
              </span>
            </div>
          </div>
        </div>
      </div>
      <FigureCaption demoHref={visual.demoHref} />
    </figure>
  );
}
