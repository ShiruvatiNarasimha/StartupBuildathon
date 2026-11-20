import type { CSSProperties } from "react";

export type VisualState = "on" | "off";

/**
 * Timing for one element of a story visual. The transition itself lives in globals.css,
 * keyed off data-visual on the visual's root and data-story on the element.
 */
export function story(delay: number, options: { dur?: number; ease?: "out" | "in-out"; extra?: Record<string, string | number> } = {}) {
  const style: Record<string, string | number> = { "--story-delay": `${delay}s`, ...options.extra };
  if (options.dur !== undefined) style["--story-dur"] = `${options.dur}s`;
  if (options.ease === "in-out") style["--story-ease"] = "var(--ease-in-out)";
  return style as CSSProperties;
}
