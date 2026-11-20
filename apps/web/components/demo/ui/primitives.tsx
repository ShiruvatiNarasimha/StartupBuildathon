import { Badge } from "@ledgerline/ui/badge";
import { cn } from "@ledgerline/ui/lib/cn";
import type { ComponentProps, ReactNode } from "react";

/** Keyboard key, as printed in menus and tooltips. */
export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded-[4px] border border-hairline bg-raised px-1 font-mono text-[10.5px] leading-none text-fg-muted", className)}
      {...props}
    />
  );
}

/** HTTP or MCP status. Red ink only for failures. */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const failed = /^[45]\d\d$/.test(status) || status === "error";
  return (
    <Badge tone={failed ? "signal" : "neutral"} className={className}>
      {status}
    </Badge>
  );
}

/** An agent's identifier, always mono text, never a logo. */
export function AgentName({ agent, className }: { agent: string; className?: string }) {
  return <span className={cn("font-mono text-[12.5px] text-fg", className)}>{agent}</span>;
}

/** A KPI delta. `bad` paints it red; good and neutral stay quiet. */
export function Delta({ children, bad, className }: { children: ReactNode; bad?: boolean; className?: string }) {
  return <span className={cn("font-mono text-[11px] tabular-nums", bad ? "text-accent" : "text-fg-muted", className)}>{children}</span>;
}

/** A thin horizontal bar: share of the largest value. */
export function Meter({ value, max = 1, tone = "ink", className }: { value: number; max?: number; tone?: "ink" | "grey" | "red"; className?: string }) {
  const width = max > 0 ? Math.max(0, Math.min(1, value / max)) * 100 : 0;
  return (
    <span aria-hidden className={cn("block h-1 overflow-hidden rounded-full bg-sunken", className)}>
      <span
        className={cn("block h-full rounded-full transition-[width] duration-(--dur-base) ease-out", tone === "red" ? "bg-mark" : tone === "grey" ? "bg-data-grey" : "bg-fg/75")}
        style={{ width: `${width}%` }}
      />
    </span>
  );
}

/** A small icon-only button. Always give it an accessible label. */
export function IconButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-[6px] text-fg-secondary",
        "transition-colors duration-(--dur-micro) ease-out hover:bg-fg/5 hover:text-fg disabled:pointer-events-none disabled:opacity-40",
        "[&_svg]:size-4",
        className,
      )}
      {...props}
    />
  );
}

/** A quiet bordered control, for filters and menus in page headers. */
export const controlClass = cn(
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-control border border-hairline bg-raised px-2.5 text-[13px] whitespace-nowrap text-fg-body",
  "transition-colors duration-(--dur-micro) ease-out hover:border-hairline-strong hover:text-fg data-[state=open]:border-hairline-strong",
  "[&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-fg-muted",
);

/** Mono label in sentence case, the demo's only kind of "eyebrow". */
export function Label({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("font-mono text-[11px] leading-4 text-fg-muted", className)} {...props} />;
}

/** An empty state: say what's empty and why, in one or two lines. */
export function Empty({ title, children, className }: { title: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-1.5 px-6 py-14 text-center", className)}>
      <p className="text-[13.5px] font-medium text-fg">{title}</p>
      {children ? <div className="max-w-[44ch] text-[13px] leading-5 text-fg-secondary">{children}</div> : null}
    </div>
  );
}
