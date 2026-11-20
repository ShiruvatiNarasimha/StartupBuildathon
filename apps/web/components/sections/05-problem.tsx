import { Container } from "@ledgerline/ui/container";
import { Section } from "@ledgerline/ui/section";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { landing } from "@/content/landing";
import { reveal } from "@/lib/motion";
import { SectionHeading, headingId } from "../section-heading";
import { ProblemStory } from "../visuals/problem-timeline";

const { problem } = landing;

export function Problem() {
  return (
    <Section id={problem.id} aria-labelledby={headingId(problem.id)}>
      <Container className="flex flex-col gap-10 lg:gap-14">
        <SectionHeading id={headingId(problem.id)} title={problem.title} intro={problem.body} />
        <div {...reveal(2)} className="flex flex-col gap-3">
          <ProblemStory />
          <p className="type-label flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-fg-muted">
            <span>{problem.footnote}</span>
            <Link href={problem.demo.href} className="group inline-flex items-center gap-1 rounded-[4px] text-fg-secondary transition-colors duration-(--dur-micro) hover:text-fg">
              {problem.demo.label}
              <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 transition-transform duration-(--dur-micro) ease-out motion-safe:group-hover:translate-x-0.5" />
            </Link>
          </p>
        </div>
      </Container>
    </Section>
  );
}
