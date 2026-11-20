import type { CSSProperties } from "react";

/** A section's height in px before it first renders, as [phone, desktop]. */
export type Estimate = readonly [phone: number, desktop: number];

/** Inline variables read by .defer-render in globals.css (content-visibility placeholder size). */
export function estimateStyle(estimate?: Estimate) {
  return estimate ? ({ "--estimate": `${estimate[0]}px`, "--estimate-lg": `${estimate[1]}px` } as CSSProperties) : undefined;
}
