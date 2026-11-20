import { landing } from "@/content/landing";

const { chart } = landing.hero.app;

// Plot space. The SVG stretches to its box; strokes stay 1.5px via non-scaling-stroke.
const W = 600;
const H = 200;
const MAX = 9;
const GRID = [0, 3, 6, 9];

const x = (i: number, n: number) => (i / (n - 1)) * W;
const y = (v: number) => H - (v / MAX) * H;

function line(values: readonly number[]) {
  return values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i, values.length).toFixed(1)},${y(v).toFixed(1)}`).join("");
}

function area(values: readonly number[]) {
  return `${line(values)}L${W},${H}L0,${H}Z`;
}

/**
 * Agents vs humans, requests per day. Server-rendered SVG; the lines wipe in from the left
 * once on load (CSS, so it never waits for hydration).
 */
export function TrafficChart() {
  const crossX = (chart.crossDay / (chart.agents.length - 1)) * 100;
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-[13px] font-medium text-fg">{chart.title}</p>
        <ul className="flex items-center gap-4 font-mono text-[11px] text-fg-secondary">
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-3 rounded-full bg-fg" />
            {chart.legend.agents}
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-3 rounded-full bg-data-grey" />
            {chart.legend.humans}
          </li>
        </ul>
      </div>

      <div className="relative min-h-36 flex-1">
        {/* Gridlines and their labels, in HTML so the text stays crisp. */}
        {GRID.map((g) => (
          <div key={g} className="absolute inset-x-0 border-t border-dashed border-hairline" style={{ top: `${100 - (g / MAX) * 100}%` }}>
            <span className="absolute right-0 -translate-y-full pb-0.5 font-mono text-[10px] text-fg-muted tabular-nums">
              {g === 0 ? "" : `${g}${chart.unit}`}
            </span>
          </div>
        ))}

        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="hero-chart absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <path d={area(chart.agents)} className="fill-fg/[0.045]" />
          <path d={line(chart.humans)} fill="none" className="stroke-data-grey" strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          <path d={line(chart.agents)} fill="none" className="stroke-fg" strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>

        {/* The day agents overtake humans for good. */}
        <div className="hero-chart-marker absolute inset-y-0 border-l border-fg/25" style={{ left: `${crossX}%` }}>
          <span className="absolute top-0 left-2 font-mono text-[10px] whitespace-nowrap text-fg-secondary">{chart.crossLabel}</span>
        </div>
      </div>

      <div className="flex justify-between font-mono text-[10px] text-fg-muted">
        {chart.axis.map((tick) => (
          <span key={tick}>{tick}</span>
        ))}
      </div>
    </div>
  );
}
