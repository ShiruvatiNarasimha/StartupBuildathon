import { cn } from "@ledgerline/ui/lib/cn";
import { landing } from "@/content/landing";
import { formatInt } from "@/lib/format";

const { items } = landing.product.cards.clusters;

export function ClusterPills() {
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((item, i) => (
        <li
          key={item.label}
          style={{ animationDelay: `${i * 90}ms` }}
          className={cn(
            "flex h-10 items-center justify-between gap-3 rounded-full border px-4 font-mono text-[13px] motion-safe:group-hover/bento:animate-[bento-rise_500ms_var(--ease-out)_both]",
            i === 0 ? "border-signal text-fg" : "border-hairline-strong text-fg-secondary",
          )}
        >
          <span className="flex items-center gap-2.5 truncate">
            <span aria-hidden className={cn("size-2 shrink-0 rounded-full", i === 0 ? "bg-signal" : "bg-data-grey")} />
            {item.label}
          </span>
          <span className="text-fg tabular-nums">{formatInt(item.count)}</span>
        </li>
      ))}
    </ul>
  );
}
