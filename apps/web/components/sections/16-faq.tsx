import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@ledgerline/ui/accordion";
import { Container } from "@ledgerline/ui/container";
import { Section } from "@ledgerline/ui/section";
import { landing } from "@/content/landing";
import { Inline } from "@/lib/inline";
import { reveal } from "@/lib/motion";
import { SectionHeading, headingId } from "../section-heading";
import { SmartLink } from "../smart-link";

const { faq } = landing;

export function Faq() {
  return (
    <Section id={faq.id} aria-labelledby={headingId(faq.id)} className="border-t border-hairline">
      <Container className="grid gap-x-10 gap-y-10 lg:grid-cols-12">
        <SectionHeading id={headingId(faq.id)} title={faq.title} layout="stack" className="lg:col-span-4 lg:self-start">
          <p className="max-w-[34ch] text-[14px] leading-[1.6] text-fg-secondary">
            {faq.more.text}{" "}
            <SmartLink href={faq.more.href} className="rounded-[3px] font-medium whitespace-nowrap text-fg underline decoration-hairline-strong underline-offset-4 hover:decoration-fg">
              {faq.more.link}
            </SmartLink>
          </p>
        </SectionHeading>
        <div {...reveal(1)} className="lg:col-span-8">
          <Accordion type="single" collapsible className="border-t border-fg">
            {faq.items.map((item, i) => (
              <AccordionItem key={item.q} value={`q${i + 1}`}>
                <AccordionTrigger>{item.q}</AccordionTrigger>
                <AccordionContent>
                  <Inline text={item.a} />
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </Container>
    </Section>
  );
}
