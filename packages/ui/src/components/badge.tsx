import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

export const badgeVariants = cva(
  "inline-flex h-5 items-center gap-1.5 rounded-[5px] border px-1.5 font-mono text-[11px] leading-none whitespace-nowrap tabular-nums",
  {
    variants: {
      tone: {
        neutral: "border-hairline bg-sunken text-fg-secondary",
        // Red ink: errors and failures only.
        signal: "border-mark/30 bg-mark/8 text-accent",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  },
);

type BadgeProps = ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

export function Badge({ tone, className, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
