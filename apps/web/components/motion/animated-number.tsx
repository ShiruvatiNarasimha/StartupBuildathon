"use client";

import { animate, m, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import { dur, ease } from "@/lib/motion";
import { useInViewOnce } from "@/lib/use-in-view-once";

type AnimatedNumberProps = {
  value: number;
  /** Where the count starts. */
  from?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  delay?: number;
  /**
   * "view":   count once when it enters the viewport (the default).
   * "follow": animate to each new value (e.g. switching report tabs).
   * "on"/"off": driven by a parent visual; "off" rests at `from`.
   */
  mode?: "view" | "follow" | "on" | "off";
  className?: string;
};

/**
 * The server renders the final value, so the number is right without JavaScript.
 * Counting runs on a motion value, not React state, so nothing re-renders per frame.
 */
export function AnimatedNumber({
  value,
  from = 0,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = dur.story,
  delay = 0,
  mode = "view",
  className,
}: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const count = useMotionValue(value);
  const text = useTransform(
    count,
    (v) => `${prefix}${v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`,
  );
  const stage = useInViewOnce(ref);
  // Driven numbers only count on an off → on change, never on first mount.
  const previousMode = useRef(mode);

  useEffect(() => {
    const options = { duration, delay, ease: ease.out };
    if (mode === "follow") {
      const controls = animate(count, value, { ...options, delay: 0 });
      return () => controls.stop();
    }
    const turnedOn = mode === "on" && previousMode.current === "off";
    previousMode.current = mode;
    const playing = turnedOn || (mode === "view" && stage === "play");
    const resting = mode === "off" || (mode === "view" && stage === "armed");
    if (resting) {
      count.jump(from);
      return;
    }
    if (playing) {
      count.jump(from);
      const controls = animate(count, value, options);
      return () => controls.stop();
    }
    count.jump(value);
  }, [mode, stage, value, from, duration, delay, count]);

  return (
    <m.span ref={ref} className={className}>
      {text}
    </m.span>
  );
}
