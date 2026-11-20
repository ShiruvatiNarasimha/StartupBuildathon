// The one place motion values live. Durations and easings come from @ledgerline/tokens,
// which tokens.css mirrors for the CSS-driven reveal.
import { motion as tokens } from "@ledgerline/tokens";
import type { CSSProperties } from "react";
import type { Transition } from "motion/react";

export const dur = tokens.dur;
export const ease = tokens.ease;
export const spring = tokens.spring;
export const stagger = tokens.stagger;

/**
 * The hero's live stream (seconds unless noted). Rows glide between slots on the compositor
 * with the ease.out curve; arrival gaps follow the real spacing between requests
 * (seconds × msPerSecond), clamped so a glide always finishes before the next row lands.
 */
export const streamMotion = {
  slide: dur.reveal,
  tint: 1.8,
  msPerSecond: 230,
  minGapMs: 760,
  maxGapMs: 2100,
} as const;

/** The hero's identification terminal: lines append at the bottom, snappier than the stream. */
export const terminalMotion = {
  slide: 0.32,
  tint: 1.4,
  msPerSecond: 700,
  minGapMs: 900,
  maxGapMs: 1700,
} as const;

/** At most six items stagger; the rest share the last delay. */
export function staggerDelay(index: number, step: number = stagger) {
  return Math.min(index, tokens.maxStaggered - 1) * step;
}

export const transition = {
  micro: { duration: dur.micro, ease: ease.out },
  base: { duration: dur.base, ease: ease.out },
  reveal: { duration: dur.reveal, ease: ease.out },
  story: { duration: dur.story, ease: ease.out },
  layout: spring.layout,
  /** For resetting a visual to its start state while it is invisible. */
  instant: { duration: 0 },
} satisfies Record<string, Transition>;

/**
 * The standard reveal (y 16 → 0, opacity 0 → 1, once at 15% into the viewport), done in CSS so
 * it costs no JavaScript per element and degrades to visible content without scripts.
 * Spread onto a wrapper that has no transition utilities of its own.
 */
export function reveal(index = 0, options: { at?: "default" | "center"; slow?: boolean; fade?: boolean } = {}) {
  const style = { "--i": Math.min(index, tokens.maxStaggered - 1) } as CSSProperties;
  if (options.slow) (style as Record<string, string>)["--reveal-dur"] = "900ms";
  const kind = options.at === "center" ? "center" : options.fade ? "fade" : "";
  return { "data-reveal": kind, style };
}

/**
 * Per-element timing for CSS story visuals (globals.css, [data-story]). Delay and duration are
 * in seconds; `from` is the starting scale for "grow-x".
 */
export function storyVars(delay: number, options: { dur?: number; from?: number } = {}) {
  const style: Record<string, string | number> = { "--story-delay": `${delay}s` };
  if (options.dur !== undefined) style["--story-dur"] = `${options.dur}s`;
  if (options.from !== undefined) style["--story-from"] = options.from;
  return style as CSSProperties;
}

/** For above-the-fold entrances that must not wait for hydration (the hero). CSS keyframes. */
export function heroReveal(index: number) {
  return { "data-hero-reveal": "", style: { "--i": index } as CSSProperties };
}
