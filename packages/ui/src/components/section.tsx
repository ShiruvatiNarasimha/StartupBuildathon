import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

export type SectionTheme = "paper" | "wash" | "ink";

type SectionProps = ComponentProps<"section"> & {
  theme?: SectionTheme;
  /** "default" applies the page rhythm: 64px mobile, 88px tablet, 104px desktop. */
  rhythm?: "default" | "none";
};

export function Section({ theme = "paper", rhythm = "default", className, ...props }: SectionProps) {
  return (
    <section
      data-surface={theme}
      className={cn("bg-surface text-fg-body", rhythm === "default" && "py-16 md:py-22 lg:py-26", className)}
      {...props}
    />
  );
}
