import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { landing } from "@/content/landing";

const { common } = landing;

/** Every product figure is labeled illustrative (truth rule 3), and opens the same view in the demo. */
export function FigureCaption({ demoHref }: { demoHref?: string }) {
  return (
    <figcaption className="type-label flex items-center justify-between gap-4 text-fg-muted">
      <span>{common.illustrative}</span>
      {demoHref ? (
        <Link href={demoHref} className="group inline-flex items-center gap-1 rounded-[4px] text-fg-secondary transition-colors duration-(--dur-micro) hover:text-fg">
          {common.openInDemo}
          <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 transition-transform duration-(--dur-micro) ease-out motion-safe:group-hover:translate-x-0.5" />
        </Link>
      ) : null}
    </figcaption>
  );
}
