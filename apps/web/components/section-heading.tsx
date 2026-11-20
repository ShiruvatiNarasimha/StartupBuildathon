import { cn } from "@ledgerline/ui/lib/cn";
import type { ReactNode } from "react";
import { Inline } from "@/lib/inline";
import { reveal } from "@/lib/motion";

type SectionHeadingProps = {
  /** Id of the h2, referenced by the section's aria-labelledby. */
  id: string;
  title: string;
  intro?: string;
  /** Extra content under the intro, e.g. a footnote or a link. */
  children?: ReactNode;
  /**
   * "split": title across seven columns, intro on its last baseline to the right (desktop).
   * "stack": intro under the title, for narrow columns.
   */
  layout?: "split" | "stack";
  className?: string;
};

/** Section headings state a fact. No eyebrows, no numbering. */
export function SectionHeading({ id, title, intro, children, layout = "split", className }: SectionHeadingProps) {
  const split = layout === "split";
  return (
    // Revealed as one unit: in the split layout a short title sits lower than its intro, and
    // revealing each on its own would show the intro first.
    <div {...reveal(0)} className={cn("grid gap-x-10 gap-y-5", split && "lg:grid-cols-12 lg:items-end", className)}>
      <h2 id={id} className={cn("type-h2 max-w-[20ch] text-fg", split && "lg:col-span-7")}>
        {title}
      </h2>
      {intro || children ? (
        <div className={cn("flex flex-col gap-4", split && "lg:col-span-5 lg:pb-1")}>
          {intro ? (
            <p className="type-body-l max-w-[52ch] text-fg-secondary">
              <Inline text={intro} />
            </p>
          ) : null}
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** Heading ids follow one pattern so sections, nav and Agent View can find them. */
export function headingId(sectionId: string) {
  return `${sectionId}-title`;
}
