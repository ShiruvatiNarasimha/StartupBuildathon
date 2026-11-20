import { Container } from "@ledgerline/ui/container";
import { Section } from "@ledgerline/ui/section";
import { landing } from "@/content/landing";
import { reveal } from "@/lib/motion";
import { GetReportForm } from "../get-report-form";
import { SectionHeading, headingId } from "../section-heading";

const { getReport } = landing;

export function GetReport() {
  return (
    <Section id={getReport.id} theme="ink" aria-labelledby={headingId(getReport.id)}>
      <Container className="grid items-start gap-x-10 gap-y-12 lg:grid-cols-12">
        <div className="flex flex-col gap-10 lg:col-span-5">
          <SectionHeading id={headingId(getReport.id)} title={getReport.title} intro={getReport.sub} layout="stack" />
          <div {...reveal(2)} className="flex flex-col gap-3">
            <p className="text-[13px] text-fg-secondary">{getReport.includesTitle}</p>
            <ul className="flex flex-col border-t border-hairline">
              {getReport.includes.map((item) => (
                <li key={item} className="border-b border-hairline py-2.5 text-[15px] text-fg">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div {...reveal(1)} className="lg:col-span-6 lg:col-start-7">
          <GetReportForm />
        </div>
      </Container>
    </Section>
  );
}
