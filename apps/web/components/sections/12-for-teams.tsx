import { Container } from "@ledgerline/ui/container";
import { Section } from "@ledgerline/ui/section";
import { landing } from "@/content/landing";
import { reveal } from "@/lib/motion";
import { SectionHeading, headingId } from "../section-heading";
import { ForTeamsTabs } from "../visuals/for-teams-tabs";

const { forTeams } = landing;

export function ForTeams() {
  return (
    <Section id={forTeams.id} aria-labelledby={headingId(forTeams.id)}>
      <Container className="flex flex-col gap-14 lg:gap-16">
        <SectionHeading id={headingId(forTeams.id)} eyebrow={forTeams.eyebrow} title={forTeams.title} />
        <div {...reveal(0)}>
          <ForTeamsTabs />
        </div>
      </Container>
    </Section>
  );
}
