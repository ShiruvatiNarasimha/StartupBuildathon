import { Button } from "@ledgerline/ui/button";
import { Container } from "@ledgerline/ui/container";
import { cn } from "@ledgerline/ui/lib/cn";
import { Section } from "@ledgerline/ui/section";
import { landing } from "@/content/landing";
import { reveal } from "@/lib/motion";
import { SectionHeading, headingId } from "../section-heading";

const { pricing } = landing;

/** A rate sheet, not a row of cards: four ruled columns, the featured one marked in ink. */
export function Pricing() {
  return (
    <Section id={pricing.id} aria-labelledby={headingId(pricing.id)} className="border-t border-hairline">
      <Container className="flex flex-col gap-10 lg:gap-14">
        <SectionHeading id={headingId(pricing.id)} title={pricing.title} layout="stack">
          <p className="type-label text-fg-muted">{pricing.note}</p>
        </SectionHeading>

        <ul className="grid border-b border-hairline md:grid-cols-2 lg:grid-cols-4">
          {pricing.tiers.map((tier, i) => (
            <li
              key={tier.name}
              {...reveal(i)}
              className={cn(
                "flex flex-col gap-6 border-t pt-5 pb-8 md:px-6 lg:first:pl-0 lg:last:pr-0",
                tier.featured ? "border-t-2 border-fg" : "border-hairline-strong",
                i % 2 === 1 && "md:border-l md:border-l-hairline",
                i > 0 && "lg:border-l lg:border-l-hairline",
                i % 2 === 0 && "md:pl-0 lg:pl-6",
              )}
            >
              <div className="flex min-h-5 items-center justify-between gap-3">
                <h3 className="text-[15px] font-medium text-fg">{tier.name}</h3>
                {tier.featured ? <p className="type-label text-fg-secondary">{pricing.featuredLabel}</p> : null}
              </div>
              <div className="flex flex-col gap-2">
                <p className="font-display text-[30px] leading-[1.05] font-semibold tracking-[-0.02em] wrap-anywhere text-fg font-stretch-90%">{tier.price}</p>
                <p className="text-[14px] text-fg-secondary">
                  <span className="sr-only">{pricing.forLabel}: </span>
                  {tier.for}
                </p>
              </div>
              <div>
                <p className="sr-only">{pricing.includesLabel}</p>
                <ul className="flex flex-col border-t border-hairline">
                  {tier.includes.map((item) => (
                    <li key={item} className="border-b border-hairline py-2 text-[14px] text-fg-body">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <Button asChild variant={tier.featured ? "primary" : "secondary"} className="mt-auto w-full">
                <a href={tier.cta.href}>{tier.cta.label}</a>
              </Button>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
