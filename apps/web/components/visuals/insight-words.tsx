"use client";

import { m, useInView, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { useMotionEnhanced } from "@/lib/use-in-view-once";

function Word({ word, index, count, progress }: { word: string; index: number; count: number; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, [index / count, (index + 1) / count], [0.2, 1]);
  return <m.span style={{ opacity }}>{word}</m.span>;
}

/**
 * Each word's opacity runs from 0.2 to 1 as the band crosses the middle of the viewport.
 * Until hydration (and always under reduced motion) the text renders plain, at full opacity.
 * Words only dim once the band is a screen away: dimmed text fails contrast checks at load.
 */
export function InsightWords({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionOk = useMotionEnhanced();
  const near = useInView(ref, { once: true, margin: "0px 0px 100% 0px" });
  const enhanced = motionOk && near;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.75", "end 0.45"] });
  const words = text.split(" ");

  return (
    <span ref={ref}>
      {enhanced
        ? words.map((word, i) => (
            <span key={`${word}-${i}`}>
              <Word word={word} index={i} count={words.length} progress={scrollYProgress} />
              {i < words.length - 1 ? " " : null}
            </span>
          ))
        : text}
    </span>
  );
}
