import { cn } from "@ledgerline/ui/lib/cn";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { demoCopy } from "@/content/demo/copy";
import { MobileNav, MobileSearch } from "../shell/mobile-nav";

export type Crumb = { label: string; href?: string };

type DemoPageProps = {
  /** Trail after the workspace name. The last crumb is the current page. */
  crumbs: readonly Crumb[];
  /** Controls in the sticky bar, right-aligned. */
  actions?: ReactNode;
  children: ReactNode;
  /** Full-bleed pages (the live stream) manage their own padding and scroll. */
  bleed?: boolean;
};

/**
 * One page of the demo app: a sticky bar with the breadcrumb trail, then the content. Below
 * 1024px the same bar carries the navigation and search buttons, so there is only ever one bar.
 */
export function DemoPage({ crumbs, actions, children, bleed = false }: DemoPageProps) {
  return (
    <div className={cn("flex min-h-full flex-col", bleed && "h-full")}>
      <div className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b border-hairline bg-[color-mix(in_oklab,var(--raised)_92%,transparent)] pr-2 pl-1.5 backdrop-blur-md sm:gap-3 sm:pr-4 lg:px-6">
        <MobileNav />
        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <ol className="flex min-w-0 items-center gap-2 text-[13px] whitespace-nowrap">
            <li className="text-fg-muted max-lg:font-medium max-lg:text-fg">{demoCopy.workspace.name}</li>
            {crumbs.map((crumb, i) => {
              const last = i === crumbs.length - 1;
              return (
                <Fragment key={`${crumb.label}-${i}`}>
                  <li aria-hidden className={cn("text-hairline-strong", !last && "hidden md:block")}>
                    /
                  </li>
                  <li className={cn("min-w-0", !last && "hidden md:block")}>
                    {crumb.href && !last ? (
                      <Link href={crumb.href} className="rounded-[4px] text-fg-secondary transition-colors duration-(--dur-micro) hover:text-fg">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span aria-current={last ? "page" : undefined} className={cn("block truncate", last ? "font-medium text-fg max-lg:font-normal max-lg:text-fg-secondary" : "text-fg-secondary")}>
                        {crumb.label}
                      </span>
                    )}
                  </li>
                </Fragment>
              );
            })}
          </ol>
        </nav>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        <MobileSearch />
      </div>
      {bleed ? children : <div className="mx-auto w-full max-w-340 flex-1 px-4 pt-6 pb-16 sm:px-6 lg:pt-7">{children}</div>}
    </div>
  );
}

type PageTitleProps = {
  title: ReactNode;
  sub?: ReactNode;
  /** Right side: filters, range, primary action. */
  children?: ReactNode;
  /** Small line above the title, e.g. a status. */
  meta?: ReactNode;
  className?: string;
};

export function PageTitle({ title, sub, children, meta, className }: PageTitleProps) {
  return (
    <header className={cn("mb-6 flex flex-col gap-4 lg:mb-7 lg:flex-row lg:items-end lg:justify-between", className)}>
      <div className="flex min-w-0 flex-col gap-1.5">
        {meta}
        <h1 className="font-display text-[26px] leading-[1.1] font-semibold tracking-[-0.02em] text-balance text-fg font-stretch-92% sm:text-[28px]">
          {title}
        </h1>
        {sub ? <p className="max-w-[72ch] text-[13.5px] leading-5 text-pretty text-fg-secondary">{sub}</p> : null}
      </div>
      {children ? <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}
