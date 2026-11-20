import { cn } from "@ledgerline/ui/lib/cn";
import { landing } from "@/content/landing";

const { segments, sample } = landing.product.cards.picks;

/** "You vs category" as one stacked bar. Only "you" carries the signal. */
export function PickShare() {
  const last = segments.length - 1;
  return (
    <div className="flex flex-col gap-5">
      {/* 2px surface gaps separate the segments. */}
      <div aria-hidden className="flex h-6 origin-left gap-0.5 motion-safe:group-hover/bento:animate-[bento-grow_800ms_var(--ease-out)_both]">
        {segments.map((segment, i) => (
          <span
            key={segment.name}
            className={cn("you" in segment ? "bg-signal" : "bg-data-grey", i === last && "rounded-r-[4px]")}
            style={{ flexGrow: segment.share, flexBasis: 0 }}
          />
        ))}
      </div>
      <ul className="flex flex-col gap-2">
        {segments.map((segment) => (
          <li key={segment.name} className="flex items-center gap-2.5 text-sm">
            <span aria-hidden className={cn("size-2.5 rounded-[3px]", "you" in segment ? "bg-signal" : "bg-data-grey")} />
            <span className={"you" in segment ? "font-medium text-fg" : "text-fg-secondary"}>{segment.name}</span>
            <span className="ml-auto font-mono text-[13px] text-fg tabular-nums">{segment.share}%</span>
          </li>
        ))}
      </ul>
      <p className="font-mono text-[11px] text-fg-muted">{sample}</p>
    </div>
  );
}
