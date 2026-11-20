import { cn } from "@ledgerline/ui/lib/cn";
import { landing } from "@/content/landing";
import { formatInt } from "@/lib/format";

const { filters, steps, highlight } = landing.product.cards.funnel;

export function FunnelBars() {
  const max = Math.max(...steps.map((step) => step.value));
  return (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-wrap gap-2">
        {filters.map((filter, i) => (
          <li
            key={filter}
            className={cn(
              "flex h-7 items-center rounded-full border px-3 font-mono text-xs",
              i === 0 ? "border-ink bg-ink text-paper" : "border-hairline-strong text-fg-secondary",
            )}
          >
            {filter}
          </li>
        ))}
      </ul>
      <ol className="flex flex-col gap-3">
        {steps.map((step, i) => (
          <li key={step.label} className="grid grid-cols-[112px_minmax(0,1fr)_52px] items-center gap-3 sm:grid-cols-[140px_minmax(0,1fr)_56px]">
            <span className="truncate text-sm text-fg-secondary">{step.label}</span>
            <span className="h-5" aria-hidden>
              <span
                className={cn(
                  "block h-full origin-left rounded-r-[4px] motion-safe:group-hover/bento:animate-[bento-grow_700ms_var(--ease-out)_both]",
                  step.label === highlight ? "bg-signal" : "bg-data-grey",
                )}
                style={{ width: `${(step.value / max) * 100}%`, animationDelay: `${i * 60}ms` }}
              />
            </span>
            <span className="text-right font-mono text-[13px] text-fg tabular-nums">{formatInt(step.value)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
