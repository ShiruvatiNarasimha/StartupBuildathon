import { cn } from "@ledgerline/ui/lib/cn";
import { accountsCopy } from "@/content/demo/copy-production";
import { STAGES, type Stage } from "@/lib/demo/accounts";

/**
 * Five steps from docs read to paid. Filled up to the account's stage; a stuck account shows
 * the step it failed at in red.
 */
export function ProgressDots({ stage, stuck, className }: { stage: Stage; stuck?: boolean; className?: string }) {
  const reached = STAGES.indexOf(stage) + 1;
  const label = accountsCopy.steps.slice(0, reached + 1).join(" → ");
  return (
    <span role="img" aria-label={label} className={cn("flex items-center gap-1", className)}>
      {accountsCopy.steps.map((step, i) => {
        const done = i <= reached;
        const failedHere = stuck && i === reached + 1;
        return (
          <span
            key={step}
            className={cn(
              "h-1.5 w-4 rounded-full",
              failedHere ? "bg-mark" : done ? (stage === "paid" ? "bg-fg" : "bg-fg/70") : "bg-hairline",
            )}
          />
        );
      })}
    </span>
  );
}
