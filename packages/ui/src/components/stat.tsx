import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn";

type StatProps = Omit<ComponentProps<"div">, "children"> & {
  /** The big number. A ReactNode so it can be wrapped in a count-up. */
  value: ReactNode;
  label: ReactNode;
  /** Usually a <Footnote />, rendered at the end of the label. */
  footnote?: ReactNode;
};

export function Stat({ value, label, footnote, className, ...props }: StatProps) {
  return (
    <div className={cn("flex flex-col gap-4", className)} {...props}>
      <p className="type-number text-fg">{value}</p>
      <p className="type-body max-w-[34ch] text-fg-secondary">
        {label}
        {footnote}
      </p>
    </div>
  );
}
