import { CodeBlock } from "@ledgerline/ui/code-block";
import { Container } from "@ledgerline/ui/container";
import { Section } from "@ledgerline/ui/section";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ledgerline/ui/tabs";
import { landing } from "@/content/landing";
import { highlight } from "@/lib/highlight";
import { reveal } from "@/lib/motion";
import { SectionHeading, headingId } from "../section-heading";

const { install, common } = landing;
const { privacy } = install;

// Every tab gets the height of the longest snippet, so switching tabs never shifts the page.
const maxLines = Math.max(...install.tabs.map((tab) => tab.code.split("\n").length));
const codeMinHeight = `calc(2.75rem + 2.5rem + ${maxLines} * 1.25rem)`;

function PrivacyColumn({ label, items }: { label: string; items: readonly string[] }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] font-medium text-fg">{label}</p>
      <ul className="flex flex-col border-t border-hairline">
        {items.map((item) => (
          <li key={item} className="border-b border-hairline py-2.5 text-[14px] leading-[1.55] text-fg-body">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function Install() {
  const highlighted = await Promise.all(install.tabs.map((tab) => highlight(tab.code, tab.lang)));
  return (
    <Section id={install.id} aria-labelledby={headingId(install.id)} className="border-t border-hairline">
      <Container className="flex flex-col gap-16 lg:gap-20">
        <div className="grid items-start gap-x-10 gap-y-12 lg:grid-cols-12">
          <div className="flex flex-col gap-10 lg:col-span-5">
            <SectionHeading id={headingId(install.id)} title={install.title} intro={install.sub} layout="stack" />
            {/* A real procedure, so the numbers carry meaning. */}
            <ol className="flex flex-col border-t border-hairline">
              {install.steps.map((step, i) => (
                <li key={step.title} {...reveal(i)} className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 border-b border-hairline py-4">
                  <span className="font-mono text-[13px] leading-6 text-fg-muted tabular-nums">{i + 1}</span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[15px] leading-6 font-medium text-fg">{step.title}</span>
                    <span className="text-[14px] leading-[1.55] text-fg-secondary">{step.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div {...reveal(1)} className="min-w-0 lg:col-span-7 lg:pt-2">
            <Tabs defaultValue={install.tabs[0]?.id} className="gap-4">
              <TabsList variant="segmented" aria-label={install.tabsLabel} className="max-w-full overflow-x-auto">
                {install.tabs.map((tab) => (
                  <TabsTrigger key={tab.id} value={tab.id}>
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {install.tabs.map((tab, i) => (
                <TabsContent
                  key={tab.id}
                  value={tab.id}
                  // Crossfade in over 200ms inside a fixed-height block, so nothing shifts.
                  className="rounded-panel motion-safe:animate-[fade-only_200ms_var(--ease-out)]"
                >
                  <CodeBlock
                    html={highlighted[i] ?? ""}
                    code={tab.code}
                    label={tab.file}
                    copyLabel={common.copyCode}
                    copiedLabel={common.copied}
                    className="flex flex-col"
                    style={{ minHeight: codeMinHeight }}
                  />
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </div>

        {/* Trust, stated as plainly as a data sheet. */}
        <div {...reveal(0)} className="grid gap-x-10 gap-y-8 border-t border-fg pt-8 lg:grid-cols-12">
          <h3 className="type-h3 text-fg lg:col-span-4">{privacy.title}</h3>
          <div className="grid gap-x-10 gap-y-8 md:grid-cols-2 lg:col-span-8">
            <PrivacyColumn {...privacy.sees} />
            <PrivacyColumn {...privacy.never} />
            <p className="text-[14px] leading-[1.55] text-fg-secondary md:col-span-2">
              {privacy.neutral} <span className="font-mono text-[12px] text-fg-muted">{privacy.security}</span>
            </p>
          </div>
        </div>
      </Container>
    </Section>
  );
}
