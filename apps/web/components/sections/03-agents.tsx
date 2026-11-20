import { Container } from "@ledgerline/ui/container";
import { landing } from "@/content/landing";
import { reveal } from "@/lib/motion";

const { agents } = landing;

export function Agents() {
  return (
    <section id={agents.id} data-surface="ink" aria-labelledby="agents-title" className="bg-surface text-fg-body">
      <Container>
        <div className="flex flex-col items-center gap-5 border-t border-hairline py-12 text-center">
          <p id="agents-title" className="text-sm text-fg-secondary">
            {agents.label}
          </p>
          {/* Fade in with a 40ms stagger. No marquee. */}
          <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 font-mono text-[15px] text-fg-secondary [--stagger:40ms]">
            {agents.items.map((item, i) => (
              <li key={item} {...reveal(i, { fade: true })}>
                <span className="transition-colors duration-(--dur-micro) hover:text-paper">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
