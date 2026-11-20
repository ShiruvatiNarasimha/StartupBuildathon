import { BrandMark } from "@ledgerline/ui/brand-mark";
import { buttonVariants } from "@ledgerline/ui/button";
import { Container } from "@ledgerline/ui/container";
import { cn } from "@ledgerline/ui/lib/cn";
import { ArrowRight, ArrowUp } from "lucide-react";
import { landing } from "@/content/landing";
import { markdownStats, toMarkdown } from "@/content/to-markdown";
import { formatInt } from "@/lib/format";
import { TryAgentView } from "../agent-view/agent-view-toggle";
import { SmartLink } from "../smart-link";

const { footer, common, agentView } = landing;
const LINK = "rounded-[4px] text-[14px] text-fg-secondary transition-colors duration-(--dur-micro) hover:text-fg";

/** The site's own claim, measured: what an agent receives from /index.md. */
function AgentPanel() {
  const stats = markdownStats(toMarkdown().markdown);
  return (
    <div className="flex flex-col gap-4 rounded-card border border-hairline bg-raised p-5">
      <div className="flex flex-col gap-1.5">
        <p className="text-[15px] font-medium text-fg">{footer.agent.title}</p>
        <p className="text-[14px] leading-[1.55] text-fg-secondary">{footer.agent.body}</p>
      </div>
      <p className="font-mono text-[12px] text-fg-muted">
        <span className="text-fg">{agentView.request}</span> · ≈ {formatInt(stats.tokens)} {agentView.tokensLabel} · {stats.links}{" "}
        {agentView.linksLabel}
      </p>
      <TryAgentView text={footer.agent.action} className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "group w-fit")}>
        <ArrowRight
          aria-hidden
          strokeWidth={1.5}
          className="transition-transform duration-(--dur-micro) ease-out motion-safe:group-hover:translate-x-0.5"
        />
      </TryAgentView>
    </div>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer id={footer.id} data-surface="ink" className="bg-surface text-fg-body">
      <Container className="flex flex-col gap-14 pb-8 lg:gap-16">
        <div className="grid gap-x-10 gap-y-12 border-t border-hairline pt-14 lg:grid-cols-12 lg:pt-16">
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="flex flex-col gap-3">
              <a href={footer.backToTop.href} aria-label={landing.nav.homeLabel} className="flex w-fit items-center gap-2.5 rounded-[6px] text-fg">
                <BrandMark />
                <span className="font-display text-[19px] font-semibold tracking-[-0.02em] font-stretch-92%">{common.brand}</span>
              </a>
              <p className="max-w-[34ch] text-[15px] leading-[1.6] text-fg-secondary">{footer.tagline}</p>
            </div>
            <div className="max-w-md">
              <AgentPanel />
            </div>
          </div>

          <nav aria-label={footer.navLabel} className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:col-span-6 lg:col-start-7">
            {footer.columns.map((column) => (
              <div key={column.title} className="flex flex-col gap-4">
                <p className="type-label text-fg-muted">{column.title}</p>
                <ul className="flex flex-col gap-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <SmartLink href={link.href} className={cn(LINK, link.label.startsWith("/") && "font-mono text-[13px]")}>
                        {link.label}
                      </SmartLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-4 border-t border-hairline pt-6 text-[13px] text-fg-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span>
              © {year} {common.brand}
            </span>
            {footer.legal.map((link) => (
              <SmartLink key={link.label} href={link.href} className={cn(LINK, "text-[13px]")}>
                {link.label}
              </SmartLink>
            ))}
          </div>
          <a
            href={footer.backToTop.href}
            className="group flex w-fit items-center gap-1.5 rounded-[4px] transition-colors duration-(--dur-micro) hover:text-fg"
          >
            {footer.backToTop.label}
            <ArrowUp
              aria-hidden
              strokeWidth={1.5}
              className="size-3.5 transition-transform duration-(--dur-micro) ease-out motion-safe:group-hover:-translate-y-0.5"
            />
          </a>
        </div>
      </Container>
    </footer>
  );
}
