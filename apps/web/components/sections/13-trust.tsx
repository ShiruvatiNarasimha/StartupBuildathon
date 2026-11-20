import { Container } from "@ledgerline/ui/container";
import { Section } from "@ledgerline/ui/section";
import { Eraser, EyeOff, Lock, Scale, type LucideIcon } from "lucide-react";
import { landing } from "@/content/landing";
import { reveal } from "@/lib/motion";
import { SectionHeading, headingId } from "../section-heading";

const { trust } = landing;

const ICONS: Record<(typeof trust.items)[number]["icon"], LucideIcon> = {
  scale: Scale,
  "eye-off": EyeOff,
  eraser: Eraser,
  lock: Lock,
};

export function Trust() {
  return (
    <Section id={trust.id} aria-labelledby={headingId(trust.id)}>
      <Container className="flex flex-col gap-14 lg:gap-20">
        <SectionHeading id={headingId(trust.id)} eyebrow={trust.eyebrow} title={trust.title} />
        <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {trust.items.map((item, i) => {
            const Icon = ICONS[item.icon];
            return (
              <li key={item.icon} {...reveal(i)} className="flex flex-col gap-4 border-t border-hairline pt-6">
                <Icon aria-hidden strokeWidth={1.5} className="size-6 text-fg" />
                <h3 className="type-body-l font-semibold text-fg">{item.title}</h3>
                {item.line ? <p className="type-body text-fg-secondary">{item.line}</p> : null}
              </li>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}
