import { Container } from "@ledgerline/ui/container";
import { cn } from "@ledgerline/ui/lib/cn";
import { landing, type SectionId } from "@/content/landing";
import { markdownStats, toMarkdown } from "@/content/to-markdown";
import { formatInt } from "@/lib/format";

const { agentView } = landing;

/**
 * The exact Markdown an AI agent receives from /index.md, rendered as text with line numbers.
 * Rendered from the same toMarkdown() that serves /index.md, so the two cannot differ.
 */
export function AgentViewDocument() {
  const { markdown, anchors } = toMarkdown();
  const stats = markdownStats(markdown);
  const lines = markdown.replace(/\n$/, "").split("\n");
  const sectionAt = new Map(Object.entries(anchors).map(([id, line]) => [line, id as SectionId]));

  return (
    // Pulled up under the transparent nav, like the hero, so the nav always sits on ink.
    <main id="main" tabIndex={-1} data-surface="ink" className="-mt-14 min-h-screen bg-surface pt-14 text-fg-body outline-none">
      <Container className="flex flex-col gap-10 pt-14 pb-24 lg:pt-20">
        <header className="flex max-w-[62ch] flex-col gap-4">
          <p className="type-body-l text-fg">{agentView.header}</p>
          <p className="font-mono text-[13px] text-fg-secondary">
            ≈ {formatInt(stats.tokens)} {agentView.tokensLabel} · {stats.links} {agentView.linksLabel} · {agentView.servedAs}
          </p>
        </header>

        <figure aria-label={agentView.documentLabel} className="overflow-hidden rounded-panel border border-hairline bg-raised">
          <figcaption className="flex h-11 items-center gap-3 border-b border-hairline px-5 font-mono text-xs text-fg-secondary">
            <span aria-hidden className="size-1.5 rounded-full bg-signal" />
            {agentView.request}
          </figcaption>
          <pre tabIndex={0} className="overflow-x-auto py-5 font-mono text-[13px] leading-[1.6] -outline-offset-2">
            <code className="grid">
              {lines.map((line, i) => {
                const section = sectionAt.get(i);
                return (
                  <span
                    key={i}
                    id={section ? `md-${section}` : undefined}
                    data-md-section={section}
                    className="grid grid-cols-[3ch_minmax(0,1fr)] gap-x-3 px-4 sm:grid-cols-[4.5ch_minmax(0,1fr)] sm:gap-x-4 sm:px-5"
                  >
                    <span aria-hidden className="text-right text-fg-muted select-none">
                      {i + 1}
                    </span>
                    <span
                      className={cn(
                        "wrap-break-word whitespace-pre-wrap",
                        /^#{1,4} /.test(line) ? "font-medium text-fg" : "text-fg-secondary",
                      )}
                    >
                      {line || " "}
                    </span>
                  </span>
                );
              })}
            </code>
          </pre>
        </figure>
      </Container>
    </main>
  );
}
