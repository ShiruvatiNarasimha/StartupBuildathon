"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useState, type RefObject } from "react";

/**
 * "static": the final state, as rendered on the server. Kept for visitors who prefer reduced
 *           motion and for elements already on screen when the page hydrates.
 * "armed":  reset to the start state while still off screen, so nobody sees the jump.
 * "play":   animate to the final state. Happens once, at 15% into the viewport.
 */
export type EntranceStage = "static" | "armed" | "play";

export function useInViewOnce(ref: RefObject<Element | null>, amount = 0.15): EntranceStage {
  const reduced = useReducedMotion();
  const [stage, setStage] = useState<EntranceStage>("static");

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || !("IntersectionObserver" in window)) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setStage("play");
          observer.disconnect();
        }
      },
      { threshold: amount },
    );
    // Arm on the next frame, then start watching.
    const frame = requestAnimationFrame(() => {
      setStage("armed");
      observer.observe(el);
    });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [ref, reduced, amount]);

  return stage;
}

/** True once mounted on the client and the visitor accepts motion. Gates scroll-linked styles. */
export function useMotionEnhanced(query?: string) {
  const reduced = useReducedMotion();
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query ?? "all");
    const update = () => setMatches(media.matches);
    const frame = requestAnimationFrame(update);
    media.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", update);
    };
  }, [query]);

  return matches && !reduced;
}
