import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

type FootnoteProps = Omit<ComponentProps<"a">, "children"> & {
  /** The number shown in superscript. */
  n: number;
  /** The cited source, e.g. "https://www.mintlify.com/data". Pass target and rel for external links. */
  href: string;
  /** Accessible name, e.g. "Source 1: Mintlify, State of docs traffic". Must include the number. */
  label: string;
};

export function Footnote({ n, href, label, className, ...props }: FootnoteProps) {
  return (
    // Offset with position, not vertical-align, so the superscript never stretches the line box.
    <sup className="relative top-[-0.55em] ml-px align-baseline font-mono text-[0.66em] leading-none font-medium">
      <a
        href={href}
        aria-label={label}
        className={cn(
          "rounded-[3px] px-px text-fg-muted underline decoration-hairline-strong underline-offset-2 transition-colors duration-(--dur-micro) hover:text-fg hover:decoration-fg",
          className,
        )}
        {...props}
      >
        {n}
      </a>
    </sup>
  );
}
