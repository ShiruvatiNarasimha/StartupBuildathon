import { cn } from "@ledgerline/ui/lib/cn";

type SparklineProps = {
  values: readonly number[];
  tone?: "ink" | "grey" | "red";
  className?: string;
};

/** A trend in a few pixels. Decorative: the number beside it carries the meaning. */
export function Sparkline({ values, tone = "ink", className }: SparklineProps) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((v, i) => `${((i / (values.length - 1)) * 100).toFixed(2)},${(100 - ((v - min) / span) * 100).toFixed(2)}`).join(" ");
  return (
    <svg aria-hidden viewBox="0 -6 100 112" preserveAspectRatio="none" className={cn("h-6 w-16 overflow-visible", className)}>
      <polyline
        points={points}
        fill="none"
        strokeWidth={1.25}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
        className={tone === "red" ? "stroke-mark" : tone === "grey" ? "stroke-data-grey" : "stroke-fg/70"}
      />
    </svg>
  );
}
