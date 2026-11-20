"use client";

import { useCallback, useEffect, useState, type PointerEvent, type RefObject } from "react";

/**
 * When a looping visual may run: on screen, in a visible tab, not under a mouse (so nothing moves
 * while someone reads it), and only for visitors who accept motion.
 */
export function useLivePlayback(ref: RefObject<Element | null>, threshold = 0.3) {
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), { threshold });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, threshold]);

  useEffect(() => {
    const update = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return {
    running: inView && pageVisible && !hovered && !reduced,
    /** Held by the visitor's mouse, as opposed to off screen. */
    paused: hovered && !reduced,
    hoverProps: {
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType === "mouse") setHovered(true);
      },
      onPointerLeave: () => setHovered(false),
    },
  };
}

/**
 * Slot hand-off for lists that move rows by transform. `enter(id)` marks a new row; while it is
 * set, the list renders every row one slot back (old rows hold still, the new one waits just out
 * of view). Two frames later it clears, and every row steps one slot in the same frame.
 */
export function useSlotEntry() {
  const [entering, setEntering] = useState<number | null>(null);

  useEffect(() => {
    if (entering === null) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setEntering(null));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [entering]);

  const enter = useCallback((id: number) => setEntering(id), []);
  return { entering: entering !== null, enter };
}
