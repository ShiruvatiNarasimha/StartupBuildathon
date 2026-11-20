import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

const WIDTHS = [24, 18, 12, 6];
const BAR = 4;
const GAP = 2;

type BrandMarkProps = Omit<ComponentProps<"svg">, "children"> & {
  /** Accessible name. Omit when a visible wordmark sits next to the mark. */
  title?: string;
  /** Overrides the last bar's color where CSS variables aren't available (OG images). */
  signalColor?: string;
};

/** Four bars narrowing downward like a funnel. The last bar is the signal. */
export function BrandMark({ title, signalColor = "var(--color-signal)", className, ...props }: BrandMarkProps) {
  const height = WIDTHS.length * BAR + (WIDTHS.length - 1) * GAP;
  return (
    <svg
      viewBox={`0 0 24 ${height}`}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      className={cn("h-[18px] w-auto shrink-0", className)}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {WIDTHS.map((width, i) => (
        <rect
          key={width}
          x={(24 - width) / 2}
          y={i * (BAR + GAP)}
          width={width}
          height={BAR}
          rx={1}
          fill={i === WIDTHS.length - 1 ? signalColor : "currentColor"}
        />
      ))}
    </svg>
  );
}
