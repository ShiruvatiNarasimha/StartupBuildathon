"use client";

import { useRef } from "react";
import { useInViewOnce } from "./use-in-view-once";

/**
 * For CSS-driven story visuals (globals.css, [data-visual]). Returns a ref for the visual's root
 * and its state: "off" while armed off screen, "on" once it plays, or straight away when the
 * visual was already on screen at hydration or the visitor prefers reduced motion.
 */
export function useStoryState<T extends HTMLElement>(amount = 0.25) {
  const ref = useRef<T>(null);
  const stage = useInViewOnce(ref, amount);
  return [ref, stage === "armed" ? "off" : "on"] as const;
}
