import { ArrowDown, ArrowRight } from "lucide-react";
import { landing } from "@/content/landing";

const { engines } = landing.how;

function EngineCard({ name, role, inputs }: { name: string; role: string; inputs: readonly string[] }) {
  return (
    <div className="flex flex-col gap-4 rounded-card border border-hairline bg-raised p-5">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-display text-[19px] leading-tight font-semibold tracking-[-0.01em] text-fg font-stretch-94%">{name}</p>
        <p className="font-mono text-[12px] text-fg-muted">{role}</p>
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {inputs.map((input) => (
          <li key={input} className="rounded-[5px] border border-hairline bg-sunken px-2 py-1 font-mono text-[11px] leading-none text-fg-body">
            {input}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Two engines feed one diagnosis. A schematic, drawn in HTML with an SVG connector. */
export function EnginesDiagram() {
  return (
    <figure aria-label={engines.ariaLabel} className="grid items-center gap-3 lg:grid-cols-[minmax(0,1fr)_88px_minmax(0,0.8fr)] lg:gap-0">
      <div className="flex flex-col gap-3">
        <EngineCard {...engines.production} />
        <EngineCard {...engines.lab} />
      </div>

      {/* Desktop: two lines merge into one arrow. Mobile: a single down arrow. */}
      <div aria-hidden className="relative hidden h-full lg:block">
        <svg viewBox="0 0 88 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
          <path d="M0 25 C 44 25, 44 50, 84 50" fill="none" className="stroke-fg/40" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <path d="M0 75 C 44 75, 44 50, 84 50" fill="none" className="stroke-fg/40" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        </svg>
        <ArrowRight strokeWidth={1.5} className="absolute top-1/2 right-0 size-3.5 -translate-y-1/2 text-fg/60" />
      </div>
      <div aria-hidden className="flex justify-center py-1 lg:hidden">
        <ArrowDown strokeWidth={1.5} className="size-4 text-fg-muted" />
      </div>

      <div className="flex flex-col gap-4 rounded-card border border-fg bg-raised p-5">
        <p className="font-display text-[19px] leading-tight font-semibold tracking-[-0.01em] text-fg font-stretch-94%">{engines.diagnosis.name}</p>
        <ol className="flex flex-col">
          {engines.diagnosis.outputs.map((output) => (
            <li key={output} className="border-t border-hairline py-2.5 text-[14px] text-fg-body">
              {output}
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}
