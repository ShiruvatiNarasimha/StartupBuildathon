import { Button } from "@ledgerline/ui/button";
import { Container } from "@ledgerline/ui/container";
import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import { landing } from "@/content/landing";
import { heroReveal } from "@/lib/motion";
import { HydrateOnVisible } from "../hydrate-on-visible";
import { AppWindow } from "../visuals/dashboard/app-window";

// Code-split, still server-rendered: the first log lines paint with the HTML.
const IdentifyTerminal = dynamic(() => import("../visuals/dashboard/identify-terminal").then((mod) => mod.IdentifyTerminal));

const { hero, agents } = landing;

export function Hero() {
  return (
    <section id={hero.id} data-surface="paper" aria-labelledby="hero-title" className="relative overflow-hidden bg-surface text-fg-body">
      {/* The lower half sits on a wash band, so the product window has ground to stand on. */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[42%] border-t border-hairline bg-wash" />

      <Container className="relative pt-10 sm:pt-14 lg:pt-18">
        <a
          {...heroReveal(0)}
          href={hero.kicker.href}
          className="group inline-block border-l border-mark pl-2.5 text-[13px] leading-5 text-fg-secondary transition-colors duration-(--dur-micro) hover:text-fg"
        >
          {hero.kicker.text}{" "}
          <span className="inline-flex items-center gap-1 font-medium whitespace-nowrap text-fg">
            {hero.kicker.action}
            <ArrowRight
              aria-hidden
              strokeWidth={1.5}
              className="size-3.5 transition-transform duration-(--dur-micro) ease-out motion-safe:group-hover:translate-x-0.5"
            />
          </span>
        </a>

        {/* Editorial header: the paragraph sits on the headline's last baseline, CTAs below. */}
        <div className="mt-6 grid items-end gap-x-10 gap-y-6 lg:mt-8 lg:grid-cols-12">
          {/* The LCP element. It paints instantly and never animates. */}
          <h1 id="hero-title" className="type-display text-fg lg:col-span-7">
            {hero.title}
          </h1>
          <p {...heroReveal(1)} className="type-body-l max-w-[46ch] text-fg-secondary lg:col-span-5 lg:pb-1">
            {hero.sub}
          </p>
        </div>

        <div {...heroReveal(2)} className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6 lg:mt-10">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button asChild size="lg">
              <a href={hero.primaryCta.href}>{hero.primaryCta.label}</a>
            </Button>
            <a
              href={hero.secondaryCta.href}
              className="group inline-flex h-11 items-center gap-1.5 rounded-control text-[15px] font-medium text-fg"
            >
              {hero.secondaryCta.label}
              <ArrowRight
                aria-hidden
                strokeWidth={1.5}
                className="size-4 transition-transform duration-(--dur-micro) ease-out motion-safe:group-hover:translate-x-0.5"
              />
            </a>
          </div>
          <p className="text-[13px] text-fg-muted sm:border-l sm:border-hairline-strong sm:pl-6">{hero.microcopy}</p>
        </div>

        <div {...heroReveal(3)} className="mt-12 sm:mt-14 lg:mt-16">
          <AppWindow />
        </div>

        {/* Which agents, and how we know: a terminal tailing the identification log. */}
        <div {...heroReveal(4)} className="grid items-center gap-x-10 gap-y-6 pt-10 pb-12 lg:grid-cols-12 lg:pt-12 lg:pb-14">
          <div className="flex flex-col gap-3 lg:col-span-4">
            <p className="font-display text-[22px] leading-tight font-semibold tracking-[-0.015em] text-balance text-fg font-stretch-92%">
              {agents.label}
            </p>
            <p className="max-w-[46ch] text-[15px] leading-[1.6] text-fg-secondary">{agents.body}</p>
          </div>
          <div className="min-w-0 lg:col-span-8">
            {/* Static lines paint with the HTML; tailing starts once the browser is idle. */}
            <HydrateOnVisible when="idle" deferRender={false}>
              <IdentifyTerminal />
            </HydrateOnVisible>
          </div>
        </div>
      </Container>
    </section>
  );
}
