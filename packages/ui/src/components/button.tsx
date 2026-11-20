import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

export const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-sans font-medium whitespace-nowrap select-none",
    "transition-[background-color,border-color,color,box-shadow] duration-(--dur-micro) ease-out",
    "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
    "[&_svg]:size-4 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        // Ink on paper, paper on ink. Red is reserved for problems in the data, never for CTAs.
        primary: [
          "bg-fg text-surface shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]",
          "hover:bg-[color-mix(in_oklab,var(--fg),var(--surface)_16%)]",
        ],
        secondary: "border border-hairline-strong bg-raised text-fg hover:border-fg/35",
        ghost: "text-fg-secondary hover:bg-fg/5 hover:text-fg",
      },
      size: {
        sm: "h-8 px-3 text-[13px]",
        md: "h-9 px-3.5 text-sm",
        lg: "h-11 px-5 text-[15px]",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Render the child element (usually a link) with button styles. */
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
