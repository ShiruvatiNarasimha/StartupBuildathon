import { Button } from "@ledgerline/ui/button";
import { Container } from "@ledgerline/ui/container";
import { Section } from "@ledgerline/ui/section";
import { ArrowRight } from "lucide-react";
import { landing } from "@/content/landing";
import { reveal } from "@/lib/motion";
import { SectionHeading, headingId } from "../section-heading";
import { ReportPanel } from "../visuals/report-bars";

const { report } = landing;

export function Report() {
  return (
    <Section id={report.id} theme="wash" aria-labelledby={headingId(report.id)} className="border-t border-hairline">
      <Container className="flex flex-col gap-10 lg:gap-14">
        <SectionHeading id={headingId(report.id)} title={report.title} intro={report.sub}>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <a href={report.cta.href}>
                {report.cta.label}
                <ArrowRight aria-hidden strokeWidth={1.5} />
              </a>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <a href="/report">Run live audit now</a>
            </Button>
          </div>
        </SectionHeading>
        <div {...reveal(2)}>
          <ReportPanel />
        </div>
      </Container>
    </Section>
  );
}
