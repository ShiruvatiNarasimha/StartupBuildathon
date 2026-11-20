"use client";

import { BrandMark } from "@ledgerline/ui/brand-mark";
import { Button } from "@ledgerline/ui/button";
import { cn } from "@ledgerline/ui/lib/cn";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@ledgerline/ui/sheet";
import { Menu } from "lucide-react";
import { m } from "motion/react";
import { useEffect, useState } from "react";
import { landing } from "@/content/landing";
import { useAgentView } from "../agent-view/agent-view-context";
import { AgentViewToggle } from "../agent-view/agent-view-toggle";
import { flags } from "@/lib/flags";
import { transition } from "@/lib/motion";

const { nav, common } = landing;
const SCROLL_THRESHOLD = 24;
const SECTION_IDS = nav.links.map((link) => link.href.slice(1));

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const { view } = useAgentView();

  // The section crossing the middle of the viewport owns the underline.
  const [activeSection, setActiveSection] = useState<string | null>(null);
  // Looked up by id on each frame of scroll, so it survives sections re-rendering.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.45;
      const active = SECTION_IDS.find((id) => {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        return rect ? rect.top <= line && rect.bottom > line : false;
      });
      setActiveSection(active ?? null);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [view]);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const toggle = <AgentViewToggle />;

  return (
    <header
      id={nav.id}
      // Agent View is a dark terminal page, so the nav follows it there.
      data-surface={view === "agent" ? "ink" : "paper"}
      className={cn(
        "sticky top-0 z-40 h-14 border-b backdrop-blur-md transition-[background-color,border-color] duration-(--dur-base) ease-out",
        "bg-[color-mix(in_oklab,var(--surface)_86%,transparent)]",
        scrolled ? "border-hairline" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-full w-full max-w-page items-center gap-6 px-5 md:px-8 lg:px-10">
        <a href="#top" aria-label={nav.homeLabel} className="flex shrink-0 items-center gap-2.5 rounded-[6px] text-fg">
          <BrandMark />
          <span className="font-display text-[19px] font-semibold tracking-[-0.02em] font-stretch-92%">{common.brand}</span>
        </a>

        <nav aria-label={nav.label} className="hidden flex-1 justify-center lg:flex">
          <ul className="flex items-center gap-1">
            {nav.links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={cn(
                    "relative flex h-8 items-center rounded-[6px] px-3 text-sm transition-colors duration-(--dur-micro) hover:text-fg",
                    activeSection === link.href.slice(1) ? "text-fg" : "text-fg-secondary",
                  )}
                >
                  {link.label}
                  {activeSection === link.href.slice(1) ? (
                    <m.span
                      layoutId="nav-active"
                      aria-hidden
                      transition={transition.layout}
                      className="absolute inset-x-3 -bottom-[11px] h-px bg-fg"
                    />
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-3 lg:ml-0">
          <div className="hidden lg:block">{toggle}</div>
          {flags.signIn ? (
            <Button asChild variant="ghost" className="hidden lg:inline-flex">
              <a href={nav.signIn.href}>{nav.signIn.label}</a>
            </Button>
          ) : null}
          <Button asChild>
            <a href={nav.cta.href}>{nav.cta.label}</a>
          </Button>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" className="size-10 px-0 lg:hidden" aria-label={nav.menu.open}>
                <Menu aria-hidden strokeWidth={1.5} className="size-5!" />
              </Button>
            </SheetTrigger>
            <SheetContent closeLabel={nav.menu.close} aria-describedby={undefined}>
              <div className="flex flex-col gap-6 px-6 pt-5 pb-8">
                <SheetTitle>{nav.menu.title}</SheetTitle>
                <nav aria-label={nav.label}>
                  <ul className="flex flex-col">
                    {nav.links.map((link) => (
                      <li key={link.href}>
                        <SheetClose asChild>
                          <a href={link.href} className="type-h3 block border-b border-hairline py-3 text-fg">
                            {link.label}
                          </a>
                        </SheetClose>
                      </li>
                    ))}
                  </ul>
                </nav>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-xs text-fg-secondary">{nav.agentView.label}</span>
                  {toggle}
                </div>
                <SheetClose asChild>
                  <Button asChild size="lg">
                    <a href={nav.cta.href}>{nav.cta.label}</a>
                  </Button>
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
