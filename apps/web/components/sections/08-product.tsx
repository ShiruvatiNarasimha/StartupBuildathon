import { Card } from "@ledgerline/ui/card";
import { cn } from "@ledgerline/ui/lib/cn";
import { Container } from "@ledgerline/ui/container";
import { Section } from "@ledgerline/ui/section";
import type { ReactNode } from "react";
import { landing } from "@/content/landing";
import { reveal } from "@/lib/motion";
import { SectionHeading, headingId } from "../section-heading";
import { AlertToast } from "../visuals/bento/alert-toast";
import { ClusterPills } from "../visuals/bento/cluster-pills";
import { FunnelBars } from "../visuals/bento/funnel-bars";
import { MiniPR } from "../visuals/bento/mini-pr";
import { PickShare } from "../visuals/bento/pick-share";
import { SchemaSnippet } from "../visuals/bento/schema-snippet";
import { IllustrativeLabel } from "../visuals/illustrative-label";

const { product } = landing;
const { cards } = product;

type BentoCardProps = {
  title: string;
  body: string;
  visual: ReactNode;
  /** Desktop: text on the left, visual on the right. For the full-width closing card. */
  wide?: boolean;
  className?: string;
};

function BentoCard({ title, body, visual, wide = false, index, className }: BentoCardProps & { index: number }) {
  return (
    <div {...reveal(index)} className={cn("flex", className)}>
    <Card
      interactive
      className={cn("group/bento flex w-full flex-col gap-8", wide && "lg:grid lg:grid-cols-2 lg:items-center lg:gap-12")}
    >
      <div className="flex flex-col gap-3">
        <h3 className="type-h3 text-fg">{title}</h3>
        <p className="type-body max-w-[52ch] text-fg-secondary">{body}</p>
      </div>
      <div className="mt-auto flex flex-col gap-3">
        {visual}
        <IllustrativeLabel className="self-end" />
      </div>
    </Card>
    </div>
  );
}

// Desktop bento: [A A B] [C D E] [F F F]. Tablet: two columns. Mobile: one.
export function Product() {
  return (
    <Section id={product.id} aria-labelledby={headingId(product.id)}>
      <Container className="flex flex-col gap-14 lg:gap-20">
        <SectionHeading id={headingId(product.id)} eyebrow={product.eyebrow} title={product.title} />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <BentoCard {...cards.funnel} index={0} visual={<FunnelBars />} className="md:col-span-2" />
          <BentoCard {...cards.picks} index={1} visual={<PickShare />} />
          <BentoCard {...cards.clusters} index={2} visual={<ClusterPills />} />
          <BentoCard {...cards.fixes} index={3} visual={<MiniPR />} />
          <BentoCard {...cards.alerts} index={4} visual={<AlertToast />} />
          <BentoCard {...cards.warehouse} index={5} visual={<SchemaSnippet />} wide className="md:col-span-2 lg:col-span-3" />
        </div>
      </Container>
    </Section>
  );
}
