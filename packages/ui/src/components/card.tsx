import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

type CardProps = ComponentProps<"div"> & {
  /** Hover shifts the border color. Cards never scale. */
  interactive?: boolean;
};

export function Card({ interactive = false, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-card border border-hairline bg-raised p-5 lg:p-6",
        interactive && "transition-colors duration-(--dur-micro) ease-out hover:border-hairline-strong",
        className,
      )}
      {...props}
    />
  );
}
