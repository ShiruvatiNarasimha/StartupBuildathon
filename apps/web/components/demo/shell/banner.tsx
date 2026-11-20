import { BrandMark } from "@ledgerline/ui/brand-mark";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { demoCopy } from "@/content/demo/copy";

const { banner } = demoCopy;

/**
 * The line between the site and the app. It says plainly that this is a demo with illustrative
 * data, and keeps the way back and the way forward one click away.
 */
export function DemoBanner() {
  return (
    <div data-surface="ink" className="flex h-10 shrink-0 items-center gap-3 bg-surface px-3 text-[12.5px] text-fg-secondary sm:px-4">
      <Link href={banner.back.href} className="flex shrink-0 items-center gap-2 rounded-[5px] text-fg" aria-label={banner.back.label}>
        <BrandMark className="h-3.5 text-fg" />
        <span className="font-display text-[15px] font-semibold tracking-[-0.015em] font-stretch-92%">Opusgen</span>
      </Link>
      <span aria-hidden className="hidden h-4 w-px shrink-0 bg-hairline-strong sm:block" />
      <p className="flex min-w-0 items-center gap-2">
        <span className="shrink-0 rounded-[4px] border border-hairline-strong px-1.5 py-px font-mono text-[11px] text-fg">{banner.label}</span>
        <span className="hidden truncate md:inline">{banner.text}</span>
      </p>
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <Link
          href="/report"
          className="hidden h-7 items-center rounded-[6px] border border-hairline-strong px-2.5 font-mono text-[11.5px] text-fg transition-colors duration-(--dur-micro) hover:bg-fg/10 sm:inline-flex"
        >
          Live Agent Lab
        </Link>
        <Link
          href="/workspace"
          className="hidden h-7 items-center rounded-[6px] px-2.5 font-mono text-[11.5px] text-fg-secondary transition-colors duration-(--dur-micro) hover:bg-fg/10 hover:text-fg md:inline-flex"
        >
          Live Workspace
        </Link>
        <Link
          href={banner.back.href}
          className="hidden h-7 items-center rounded-[6px] px-2.5 text-fg-secondary transition-colors duration-(--dur-micro) hover:bg-fg/10 hover:text-fg sm:inline-flex"
        >
          {banner.back.label}
        </Link>
        <a
          href={banner.cta.href}
          className="inline-flex h-7 items-center gap-1.5 rounded-[6px] bg-fg px-2.5 font-medium text-surface transition-colors duration-(--dur-micro) hover:bg-[color-mix(in_oklab,var(--fg),var(--surface)_14%)]"
        >
          <span className="hidden sm:inline">{banner.cta.label}</span>
          <span className="sm:hidden">{banner.cta.short}</span>
          <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5" />
        </a>
      </div>
    </div>
  );
}
