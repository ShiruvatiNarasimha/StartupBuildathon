import { Footnote } from "@ledgerline/ui/footnote";
import { landing } from "@/content/landing";
import { getSource, type SourceId } from "@/content/sources";

const { common } = landing;

/** A numbered superscript that opens the cited source on the publisher's site. */
export function SourceRef({ id }: { id: SourceId }) {
  const source = getSource(id);
  return (
    <Footnote
      n={source.n}
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      label={`${common.sourcePrefix} ${source.n}: ${source.publisher}, ${source.title} (${common.newTab})`}
    />
  );
}
