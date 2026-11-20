import { cn } from "@ledgerline/ui/lib/cn";
import { landing } from "@/content/landing";

/** The mono label every product mockup carries (truth rule 3). */
export function IllustrativeLabel({ text = landing.common.illustrative, className }: { text?: string; className?: string }) {
  return (
    <span className={cn("font-mono text-[11px] leading-4 tracking-[0.04em] text-fg-muted", className)}>{text}</span>
  );
}
