import { cn } from "@ledgerline/ui/lib/cn";
import type { ComponentProps, ReactNode } from "react";

/** A bordered region of a page. Panels never shadow and never scale. */
export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("min-w-0 overflow-hidden rounded-card border border-hairline bg-raised", className)} {...props} />;
}

type PanelHeaderProps = {
  title: ReactNode;
  /** Quiet text after the title, e.g. a time window. */
  sub?: ReactNode;
  children?: ReactNode;
  className?: string;
  id?: string;
};

export function PanelHeader({ title, sub, children, className, id }: PanelHeaderProps) {
  return (
    <div className={cn("flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-hairline px-4 py-2 sm:px-5", className)}>
      <h2 id={id} className="flex min-w-0 flex-col gap-0.5 text-[13px] font-medium text-fg sm:flex-row sm:items-baseline sm:gap-2">
        {title}
        {sub ? <span className="font-normal text-fg-muted sm:truncate">{sub}</span> : null}
      </h2>
      {children ? <div className="flex items-center gap-2">{children}</div> : null}
    </div>
  );
}
