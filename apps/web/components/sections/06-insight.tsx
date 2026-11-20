import { Container } from "@ledgerline/ui/container";
import { Section } from "@ledgerline/ui/section";
import { landing } from "@/content/landing";
import { reveal } from "@/lib/motion";
import { headingId } from "../section-heading";
import { InsightWords } from "../visuals/insight-words";

const { insight } = landing;

export function Insight() {
  return (
    <Section id={insight.id} theme="signal" rhythm="none" aria-labelledby={headingId(insight.id)} className="py-22 lg:py-35">
      <Container className="flex flex-col gap-8">
        {/* Display size 64–72px on desktop, per the brief; smaller than the hero H1 on purpose. */}
        <h2
          id={headingId(insight.id)}
          className="max-w-[20ch] font-display text-[clamp(2.5rem,calc(2.5rem+2*var(--fluid)),4.5rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-balance text-fg"
        >
          <InsightWords text={insight.text} />
        </h2>
        <p {...reveal(0)} className="type-h3 text-fg">
          {insight.sub}
        </p>
      </Container>
    </Section>
  );
}
