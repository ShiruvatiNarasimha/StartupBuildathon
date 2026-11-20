import { cn } from "@ledgerline/ui/lib/cn";
import { Container } from "@ledgerline/ui/container";
import type { ReactNode } from "react";
import { landing } from "@/content/landing";
import { reveal } from "@/lib/motion";
import { SectionHeading, headingId } from "../section-heading";
import { SourceRef } from "../source-ref";
import { AgentFunnel } from "../visuals/how/agent-funnel";
import { EnginesDiagram } from "../visuals/how/engines-diagram";
import { Extras } from "../visuals/how/extras";
import { RequestInspector } from "../visuals/how/request-inspector";
import { LabRun } from "../visuals/lab-grid";
import { FixPullRequest } from "../visuals/pr-card";

const { how } = landing;
const { identify, revenue, lab, fix } = how.chapters;

type Engine = "production" | "lab" | "diagnosis";

/** Each chapter names the engine behind it, tying it back to the diagram. */
function EngineTag({ engine }: { engine: Engine }) {
  return (
    <p className="type-label flex items-center gap-2 text-fg-muted">
      <span aria-hidden className={cn("size-2 rounded-[2px]", engine === "lab" ? "border border-fg-muted" : "bg-fg-muted")} />
      {how.engines[engine].name}
    </p>
  );
}

function ChapterText({
  engine,
  title,
  body,
  children,
  className,
}: {
  engine: Engine;
  title: string;
  body: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div {...reveal(0)} className={cn("flex flex-col gap-4", className)}>
      <EngineTag engine={engine} />
      <h3 className="type-chapter text-fg">{title}</h3>
      <p className="type-body max-w-[52ch] text-fg-secondary">{body}</p>
      {children}
    </div>
  );
}

export function How() {
  return (
    <section id={how.id} data-surface="paper" aria-labelledby={headingId(how.id)} className="border-t border-hairline bg-surface text-fg-body">
      {/* Intro and the system in one picture. */}
      <Container className="flex flex-col gap-12 pt-16 md:pt-24 lg:gap-16 lg:pt-28">
        <SectionHeading id={headingId(how.id)} title={how.title} intro={how.intro} />
        <div {...reveal(2)}>
          <EnginesDiagram />
        </div>
      </Container>

      {/* 1 · Identify: text left, inspector right. */}
      <Container className="grid gap-x-10 gap-y-10 pt-20 md:pt-24 lg:grid-cols-12 lg:items-center lg:pt-28">
        <ChapterText engine={identify.engine} title={identify.title} body={identify.body} className="lg:col-span-5">
          <ul className="mt-2 flex flex-col border-t border-hairline">
            {identify.points.map((point) => (
              <li key={point.text} className="border-b border-hairline py-2.5 text-[14px] text-fg-body">
                {point.text}
                {"source" in point && point.source ? <SourceRef id={point.source} /> : null}
              </li>
            ))}
          </ul>
        </ChapterText>
        <div {...reveal(1)} className="min-w-0 lg:col-span-7">
          <RequestInspector />
        </div>
      </Container>

      {/* 2 · Revenue: title left, body right, the funnel full width below. */}
      <Container className="flex flex-col gap-10 pt-20 pb-16 md:pt-24 md:pb-24 lg:pt-28 lg:pb-28">
        <div className="grid gap-x-10 gap-y-5 lg:grid-cols-12 lg:items-end">
          <div {...reveal(0)} className="flex flex-col gap-4 lg:col-span-6">
            <EngineTag engine={revenue.engine} />
            <h3 className="type-chapter max-w-[18ch] text-fg">{revenue.title}</h3>
          </div>
          <div {...reveal(1)} className="flex flex-col gap-4 lg:col-span-5 lg:col-start-8">
            <p className="type-body text-fg-secondary">{revenue.body}</p>
            <p className="border-l border-fg pl-4 text-[15px] leading-[1.6] text-fg">{revenue.aside}</p>
          </div>
        </div>
        <div {...reveal(2)}>
          <AgentFunnel />
        </div>
      </Container>

      {/* 3 · Lab: the dark band. Sandboxes and nightly runs read as a terminal would. */}
      <div data-surface="ink" className="bg-surface text-fg-body">
        <Container className="grid gap-x-10 gap-y-10 py-16 md:py-24 lg:grid-cols-12 lg:items-start">
          {/* The run is taller than the text, so the text holds its place while it scrolls past. */}
          <ChapterText engine={lab.engine} title={lab.title} body={lab.body} className="lg:sticky lg:top-24 lg:col-span-4" />
          <div {...reveal(1)} className="min-w-0 lg:col-span-8">
            <LabRun />
          </div>
        </Container>
      </div>

      {/* 4 · Fix: the pull request leads, text follows. */}
      <Container className="grid gap-x-10 gap-y-10 pt-16 md:pt-24 lg:grid-cols-12 lg:items-center lg:pt-28">
        <div {...reveal(1)} className="order-2 min-w-0 lg:order-1 lg:col-span-7">
          <FixPullRequest />
        </div>
        <ChapterText engine={fix.engine} title={fix.title} body={fix.body} className="order-1 lg:order-2 lg:col-span-5" />
      </Container>

      <Container className="pt-16 pb-16 md:pt-20 md:pb-24 lg:pb-28">
        <div {...reveal(0)}>
          <Extras />
        </div>
      </Container>
    </section>
  );
}
