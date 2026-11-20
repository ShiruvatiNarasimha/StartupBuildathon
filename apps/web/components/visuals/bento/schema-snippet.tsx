import { landing } from "@/content/landing";

const { table, columns } = landing.product.cards.warehouse;

export function SchemaSnippet() {
  return (
    <div className="overflow-hidden rounded-card border border-hairline-strong bg-paper font-mono text-[13px]">
      <p className="border-b border-hairline px-4 py-2.5 text-fg">{table}</p>
      <dl className="flex flex-col gap-0.5 px-2 py-2">
        {columns.map((column, i) => (
          <div key={column.name} className="relative grid grid-cols-[128px_1fr] px-2 py-0.5">
            {/* Hover sweeps down the rows, as if they were landing in the warehouse. */}
            <span
              aria-hidden
              className="absolute inset-0 rounded-[4px] bg-signal/10 opacity-0 motion-safe:group-hover/bento:animate-[bento-sweep_700ms_ease-out]"
              style={{ animationDelay: `${i * 90}ms` }}
            />
            <dt className="relative text-fg">{column.name}</dt>
            <dd className="relative text-fg-muted">{column.type}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
