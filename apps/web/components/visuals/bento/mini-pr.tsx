import { Check, GitPullRequest } from "lucide-react";
import { landing } from "@/content/landing";

const { pr } = landing.product.cards.fixes;

export function MiniPR() {
  return (
    <div className="flex flex-col gap-4 rounded-card border border-hairline-strong bg-paper p-4">
      <div className="flex items-start gap-2.5">
        <GitPullRequest aria-hidden strokeWidth={1.5} className="mt-0.5 size-4 shrink-0 text-signal-text" />
        <p className="text-sm leading-5 font-medium text-fg">
          {pr.title} <span className="font-mono font-normal text-fg-muted">{pr.number}</span>
        </p>
      </div>
      <div className="flex items-center justify-between font-mono text-xs [animation-delay:150ms] motion-safe:group-hover/bento:animate-[bento-rise_500ms_var(--ease-out)_both]">
        <span className="flex items-center gap-2 text-fg">
          {/* The palette has no green, so the check is ink on a signal-tinted disc. */}
          <span className="grid size-5 place-items-center rounded-full bg-signal/15">
            <Check aria-hidden strokeWidth={2} className="size-3 text-ink" />
          </span>
          {pr.check}
        </span>
        <span className="text-fg tabular-nums">{pr.lift}</span>
      </div>
    </div>
  );
}
