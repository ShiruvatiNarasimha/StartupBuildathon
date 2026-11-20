import { landing } from "@/content/landing";
import { dur } from "@/lib/motion";
import { story, type VisualState } from "./shared";

const { events, paid, revenue } = landing.how.visuals.journey;
const STEP_S = 0.15;

export function JourneyVisual({ state }: { state: VisualState }) {
  const steps = [...events, paid];
  return (
    <div data-visual={state} className="flex w-full flex-col gap-8">
      <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {/* Events connect into one path that ends at the paid account. */}
        <span
          aria-hidden
          data-story="grow-x"
          style={story(0, { dur: STEP_S * steps.length, ease: "in-out" })}
          className="absolute top-2.75 right-[10%] left-[10%] h-0.5 origin-left bg-ink/25"
        />
        {steps.map((step, i) => {
          const isPaid = i === steps.length - 1;
          return (
            <li
              key={step}
              data-story="rise"
              style={story(i * STEP_S, { dur: dur.base })}
              className="relative flex flex-col items-center gap-3 text-center"
            >
              {isPaid ? (
                <span aria-hidden className="size-6 rounded-full border-4 border-card bg-signal outline-2 outline-signal" />
              ) : (
                <span aria-hidden className="size-6 rounded-full border-2 border-ink bg-card" />
              )}
              <span className={isPaid ? "text-sm font-semibold text-fg" : "text-xs text-fg-secondary sm:text-sm"}>{step}</span>
            </li>
          );
        })}
      </ol>
      <div data-story="rise" style={story(steps.length * STEP_S + 0.1, { dur: dur.base })} className="flex justify-end">
        <span className="inline-flex items-center gap-2 rounded-full border border-signal px-3 py-1 font-mono text-xs text-fg">
          {revenue}
        </span>
      </div>
    </div>
  );
}
