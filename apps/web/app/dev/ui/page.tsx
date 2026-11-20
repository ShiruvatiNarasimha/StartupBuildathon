// Dev-only gallery of every primitive in every state. Copy here is scaffolding, not product copy.
import { color } from "@ledgerline/tokens";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@ledgerline/ui/accordion";
import { Badge } from "@ledgerline/ui/badge";
import { BrandMark } from "@ledgerline/ui/brand-mark";
import { Button } from "@ledgerline/ui/button";
import { Card } from "@ledgerline/ui/card";
import { CodeBlock } from "@ledgerline/ui/code-block";
import { Container } from "@ledgerline/ui/container";
import { Eyebrow } from "@ledgerline/ui/eyebrow";
import { Footnote } from "@ledgerline/ui/footnote";
import { Section, type SectionTheme } from "@ledgerline/ui/section";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@ledgerline/ui/sheet";
import { Stat } from "@ledgerline/ui/stat";
import { cn } from "@ledgerline/ui/lib/cn";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ledgerline/ui/tabs";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { highlight } from "@/lib/highlight";
import { ToggleDemo } from "./toggle-demo";

export const metadata: Metadata = {
  title: "UI primitives · Opusgen",
  robots: { index: false, follow: false },
};

const TS_SAMPLE = `// middleware.ts
import { opusgen } from "@opusgen/next";
export default opusgen({ key: process.env.OPUSGEN_KEY });`;

const PY_SAMPLE = `# main.py
import os

from fastapi import FastAPI
from opusgen.fastapi import OpusgenMiddleware

app = FastAPI()
app.add_middleware(OpusgenMiddleware, key=os.environ["OPUSGEN_KEY"])`;

const TYPE_ROLES = [
  ["type-display", "Display · Archivo 600, 88% width · 80 → 44", "See what AI agents do with your product."],
  ["type-h2", "H2 · Archivo 600, 88% width · 52 → 32", "Your dashboard logged a signup. The agent installed a competitor."],
  ["type-chapter", "Chapter · Archivo 600, 90% width · 34 → 26", "Ship the fix with the proof attached."],
  ["type-h3", "H3 · Archivo 600, 94% width · 24 → 20", "Model-release alerts"],
  ["type-number", "Number · Archivo 600, 88% width · 56 → 40", "66%"],
  ["type-body-l", "Body L · IBM Plex Sans 400 · 20 → 17", "Opusgen tracks the coding agents that read your docs, sign up and call your API."],
  ["type-body", "Body · IBM Plex Sans 400 · 16 → 15", "Agents don’t click, scroll or file tickets. They read your docs as text, call your API and hit an error."],
  ["type-label text-fg-muted", "Label · IBM Plex Mono 400 · 12, sentence case", "Illustrative data"],
  ["type-data", "Data · IBM Plex Mono 400 · 13 → 12", "14:02:19 · cursor · api · POST /v1/send · 403"],
] as const;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5 border-t border-hairline pt-8">
      <h3 className="type-label text-fg-secondary">{title}</h3>
      {children}
    </div>
  );
}

function SurfaceDemo({ theme }: { theme: SectionTheme }) {
  return (
    <Section theme={theme} rhythm="none" className="py-16" aria-label={`${theme} surface`}>
      <Container className="flex flex-col gap-12">
        <div className="flex flex-col gap-4">
          <Eyebrow>{theme} surface</Eyebrow>
          <h2 className="type-h2 max-w-[18ch] text-fg">Agents became the majority user.</h2>
          <p className="type-body-l max-w-[62ch] text-fg-secondary">
            Secondary text sits at body size with a footnote
            <Footnote n={1} href="https://www.mintlify.com/blog/state-of-docs-traffic" target="_blank" rel="noopener noreferrer" label="Source 1: Mintlify, State of docs traffic (opens in a new tab)" /> and an inline{" "}
            <a href="#top" className="text-fg underline underline-offset-4">
              link
            </a>
            .
          </p>
        </div>

        {theme !== "wash" && (
          <>
            <Group title="Button · variants × sizes × states">
              <div className="flex flex-wrap items-center gap-3">
                <Button data-demo={`${theme}-primary`}>Get free report</Button>
                <Button variant="secondary" data-demo={`${theme}-secondary`}>
                  See how it works
                </Button>
                <Button variant="ghost" data-demo={`${theme}-ghost`}>
                  Sign in
                </Button>
                <Button size="lg">
                  Get your free Agent Report <ArrowRight aria-hidden strokeWidth={1.5} />
                </Button>
                <Button size="lg" variant="secondary">
                  Large secondary
                </Button>
                <Button disabled>Disabled</Button>
                <Button variant="secondary" disabled>
                  Disabled
                </Button>
                <Button asChild variant="secondary">
                  <a href="#top">Link as button</a>
                </Button>
              </div>
            </Group>

            <Group title="Badge · tones">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>200</Badge>
                <Badge>201</Badge>
                <Badge>ok</Badge>
                <Badge tone="signal">403</Badge>
                <Badge tone="signal">403 (retry 2)</Badge>
                <Badge>claude-code</Badge>
              </div>
            </Group>

            <Group title="Card · static and interactive, with Stat">
              <div className="grid gap-6 md:grid-cols-3">
                <Card>
                  <Stat
                    value="66%"
                    label="of traffic on Mintlify-hosted docs came from agents in July 2026, up from 15% in January"
                    footnote={<Footnote n={1} href="https://www.mintlify.com/blog/state-of-docs-traffic" target="_blank" rel="noopener noreferrer" label="Source 1: Mintlify, State of docs traffic (opens in a new tab)" />}
                  />
                </Card>
                <Card interactive data-demo={`${theme}-card`}>
                  <Stat value="70%" label="Interactive card. Hover shifts the border only." />
                </Card>
                <Card className="shadow-soft">
                  <Stat value="80%+" label="Card with the one allowed soft shadow." />
                </Card>
              </div>
            </Group>

            <Group title="Tabs · underline and segmented">
              <Tabs defaultValue="email">
                <TabsList aria-label="Category">
                  <TabsTrigger value="email">Email APIs</TabsTrigger>
                  <TabsTrigger value="auth">Auth</TabsTrigger>
                  <TabsTrigger value="db">Databases</TabsTrigger>
                  <TabsTrigger value="disabled" disabled>
                    Disabled
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="email" className="type-body text-fg-secondary">
                  Email APIs panel.
                </TabsContent>
                <TabsContent value="auth" className="type-body text-fg-secondary">
                  Auth panel.
                </TabsContent>
                <TabsContent value="db" className="type-body text-fg-secondary">
                  Databases panel.
                </TabsContent>
              </Tabs>
              <Tabs defaultValue="stream">
                <TabsList variant="segmented" aria-label="Panel view">
                  <TabsTrigger value="stream">Stream</TabsTrigger>
                  <TabsTrigger value="funnel">Funnel</TabsTrigger>
                </TabsList>
                <TabsContent value="stream" className="type-data text-fg-secondary">
                  Stream panel.
                </TabsContent>
                <TabsContent value="funnel" className="type-data text-fg-secondary">
                  Funnel panel.
                </TabsContent>
              </Tabs>
            </Group>

            <Group title="Segmented toggle · Agent View">
              <div className="flex flex-wrap gap-4">
                <ToggleDemo />
                <ToggleDemo initial="agent" />
              </div>
            </Group>

            <Group title="Brand mark">
              <div className="flex items-center gap-8 text-fg">
                <span className="flex items-center gap-2.5">
                  <BrandMark />
                  <span className="font-display text-[19px] font-semibold tracking-[-0.02em]">Opusgen</span>
                </span>
                <BrandMark className="h-10" title="Opusgen" />
              </div>
            </Group>
          </>
        )}
      </Container>
    </Section>
  );
}

export default async function DevUiPage() {
  if (process.env.VERCEL_ENV === "production") notFound();

  const [tsHtml, pyHtml] = await Promise.all([highlight(TS_SAMPLE, "ts"), highlight(PY_SAMPLE, "python")]);

  return (
    <main id="top">
      <Section rhythm="none" className="py-16" aria-labelledby="dev-ui-title">
        <Container className="flex flex-col gap-12">
          <div className="flex flex-col gap-3">
            <Eyebrow>Dev · not indexed</Eyebrow>
            <h1 id="dev-ui-title" className="type-h2 text-fg">
              UI primitives
            </h1>
          </div>

          <Group title="Color tokens">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {Object.entries(color).map(([name, value]) => (
                <div key={name} className="overflow-hidden rounded-control border border-hairline bg-card">
                  <div className="h-14" style={{ background: value }} />
                  <div className="px-3 py-2 font-mono text-xs leading-5 text-fg-secondary">
                    <div className="text-fg">{name}</div>
                    <div>{value}</div>
                  </div>
                </div>
              ))}
            </div>
          </Group>

          <Group title="Type scale">
            <div className="flex flex-col gap-8">
              {TYPE_ROLES.map(([className, label, sample]) => (
                <div key={label} className="grid gap-2 lg:grid-cols-[280px_1fr] lg:gap-8">
                  <p className="font-mono text-xs leading-5 text-fg-muted">{label}</p>
                  <p className={cn("text-fg", className)}>{sample}</p>
                </div>
              ))}
            </div>
          </Group>
        </Container>
      </Section>

      <SurfaceDemo theme="paper" />
      <SurfaceDemo theme="ink" />
      <SurfaceDemo theme="wash" />

      <Section rhythm="none" className="py-16" aria-label="Disclosure and code">
        <Container className="flex flex-col gap-12">
          <Group title="Accordion · single, collapsible">
            <Accordion type="single" collapsible defaultValue="q1" className="max-w-[820px]">
              <AccordionItem value="q1">
                <AccordionTrigger>Is this SEO or GEO?</AccordionTrigger>
                <AccordionContent>
                  No. GEO tools measure what chatbots say about your brand. Opusgen measures whether agents can actually use
                  your product, and what that is worth.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="q2">
                <AccordionTrigger>Do you see my users&apos; prompts?</AccordionTrigger>
                <AccordionContent>No. We see requests to your product, never the conversation between a person and their agent.</AccordionContent>
              </AccordionItem>
              <AccordionItem value="q3" disabled>
                <AccordionTrigger>Disabled item</AccordionTrigger>
                <AccordionContent>Hidden.</AccordionContent>
              </AccordionItem>
            </Accordion>
          </Group>

          <Group title="Sheet · mobile navigation">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="secondary" data-demo="sheet-trigger" className="w-fit">
                  Open sheet
                </Button>
              </SheetTrigger>
              <SheetContent closeLabel="Close menu">
                <div className="flex flex-col gap-6 px-6 pt-5 pb-8">
                  <SheetTitle>Menu</SheetTitle>
                  <nav aria-label="Mobile" className="flex flex-col">
                    {["How it works", "Product", "Why now", "Pricing", "FAQ"].map((item) => (
                      <a key={item} href="#top" className="type-h3 border-b border-hairline py-3 text-fg">
                        {item}
                      </a>
                    ))}
                  </nav>
                  <Button size="lg">Get free report</Button>
                </div>
              </SheetContent>
            </Sheet>
          </Group>

          <Group title="CodeBlock · Shiki at build time">
            <div className="grid gap-6 lg:grid-cols-2">
              <CodeBlock html={tsHtml} code={TS_SAMPLE} label="middleware.ts" copyLabel="Copy code" copiedLabel="Copied" />
              <CodeBlock html={pyHtml} code={PY_SAMPLE} label="main.py" copyLabel="Copy code" copiedLabel="Copied" />
            </div>
          </Group>
        </Container>
      </Section>
    </main>
  );
}
