import { Container } from "@ledgerline/ui/container";
import { Section } from "@ledgerline/ui/section";
import { landing } from "@/content/landing";
import { reveal } from "@/lib/motion";
import { SectionHeading, headingId } from "../section-heading";
import { SourceRef } from "../source-ref";
import { ShiftChart } from "../visuals/shift-chart";

const { shift } = landing;

export function Shift() {
  return (
    <Section id={shift.id} aria-labelledby={headingId(shift.id)} className="border-t border-hairline">
      <Container className="flex flex-col gap-12 lg:gap-16">
        <SectionHeading id={headingId(shift.id)} title={shift.title} intro={shift.body} />

        <div className="grid gap-x-10 gap-y-12 lg:grid-cols-12">
          {/* A ledger of sourced numbers: figure, line, footnote. */}
          <ul className="flex flex-col border-t border-fg lg:col-span-4">
            {shift.stats.map((stat, i) => (
              <li key={stat.value} {...reveal(i)} className="grid grid-cols-[104px_minmax(0,1fr)] gap-x-5 border-b border-hairline py-5">
                <p className="type-number text-[2.25rem]! text-fg">{stat.value}</p>
                <p className="text-[14px] leading-[1.55] text-fg-secondary">
                  {stat.label}
                  <SourceRef id={stat.source} />
                </p>
              </li>
            ))}
          </ul>

          <div {...reveal(1)} className="min-w-0 lg:col-span-8">
            <ShiftChart />
          </div>
        </div>

        <p {...reveal(2)} className="max-w-[78ch] border-l border-fg pl-5 text-[15px] leading-[1.6] text-fg-body">
          {shift.discipline.text}
          {shift.discipline.sources.map((source) => (
            <SourceRef key={source} id={source} />
          ))}
        </p>
      </Container>
    </Section>
  );
}
