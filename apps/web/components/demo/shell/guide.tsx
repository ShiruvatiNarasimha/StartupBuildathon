"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { ArrowRight, Check, X } from "lucide-react";
import Link from "next/link";
import { demoCopy } from "@/content/demo/copy";
import { GUIDE_STEPS, useDemo } from "@/lib/demo/store";

const { guide } = demoCopy;

/**
 * A four-step path through the product: one 403, from the live stream to a merged fix the lab
 * has proven. Steps tick themselves off as the visitor gets there, however they got there.
 */
export function Guide({ onNavigate }: { onNavigate?: () => void }) {
  const { state, setGuideHidden } = useDemo();
  const done = GUIDE_STEPS.filter((step) => state.guide[step]).length;
  const next = GUIDE_STEPS.find((step) => !state.guide[step]);

  if (state.guideHidden) {
    return (
      <button
        type="button"
        onClick={() => setGuideHidden(false)}
        className="flex h-8 items-center justify-between gap-2 rounded-[6px] px-2 text-[13px] text-fg-secondary transition-colors duration-(--dur-micro) hover:bg-fg/4 hover:text-fg"
      >
        {guide.show}
        <span className="font-mono text-[11px] text-fg-muted tabular-nums">{guide.progress(done, GUIDE_STEPS.length)}</span>
      </button>
    );
  }

  return (
    <section aria-labelledby="guide-title" className="rounded-card border border-hairline bg-raised p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="guide-title" className="text-[12.5px] font-medium text-fg">
          {guide.title}
        </h2>
        <div className="flex items-center gap-1">
          <span className="font-mono text-[11px] text-fg-muted tabular-nums">{guide.progress(done, GUIDE_STEPS.length)}</span>
          <button
            type="button"
            onClick={() => setGuideHidden(true)}
            aria-label={guide.hide}
            className="-mr-1 inline-flex size-6 items-center justify-center rounded-[5px] text-fg-muted transition-colors hover:bg-fg/5 hover:text-fg"
          >
            <X aria-hidden strokeWidth={1.5} className="size-3.5" />
          </button>
        </div>
      </div>
      <span aria-hidden className="mt-2.5 block h-0.5 overflow-hidden rounded-full bg-sunken">
        <span className="block h-full rounded-full bg-fg transition-[width] duration-(--dur-base) ease-out" style={{ width: `${(done / GUIDE_STEPS.length) * 100}%` }} />
      </span>

      {next ? (
        <ol className="mt-2.5 flex flex-col">
          {GUIDE_STEPS.map((step) => {
            const complete = state.guide[step];
            const current = step === next;
            const { label, href } = guide.steps[step];
            return (
              <li key={step}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  className={cn(
                    "-mx-1 flex items-start gap-2 rounded-[5px] px-1 py-1 text-[12px] leading-4 transition-colors duration-(--dur-micro)",
                    complete ? "text-fg-muted" : current ? "font-medium text-fg hover:bg-fg/4" : "text-fg-secondary hover:bg-fg/4",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "mt-px grid size-3.5 shrink-0 place-items-center rounded-full border",
                      complete ? "border-fg bg-fg text-raised" : current ? "border-fg" : "border-hairline-strong",
                    )}
                  >
                    {complete ? <Check strokeWidth={3} className="size-2.5" /> : null}
                  </span>
                  <span className={cn(complete && "line-through decoration-fg-muted/50")}>{label}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="mt-3 flex flex-col gap-2.5">
          <p className="text-[12px] leading-4 text-fg-body">{guide.done.title}</p>
          <p className="text-[12px] leading-4 text-fg-secondary">{guide.done.body}</p>
          <a
            href={guide.done.href}
            className="inline-flex h-7 items-center justify-center gap-1.5 rounded-[6px] bg-fg px-2.5 text-[12px] font-medium text-surface transition-colors hover:bg-[color-mix(in_oklab,var(--fg),var(--surface)_16%)]"
          >
            {guide.done.cta}
            <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5" />
          </a>
        </div>
      )}
    </section>
  );
}
