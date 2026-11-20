import { landing } from "@/content/landing";
import { Inline } from "@/lib/inline";

const [alerts, warehouse] = landing.how.extras;
const { common } = landing;

/** A model-release alert, as it would land in Slack or email at 06:12. */
export function AlertToast() {
  if (!alerts || !("toast" in alerts)) return null;
  const { toast } = alerts;
  return (
    <div data-surface="ink" className="flex flex-col gap-2 rounded-card border border-hairline bg-surface p-4 text-fg-body shadow-soft">
      <p className="flex items-center justify-between font-mono text-[11px] text-fg-secondary">
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-1.5 rounded-full bg-mark" />
          {toast.kind}
        </span>
        <span className="tabular-nums">{toast.time}</span>
      </p>
      <p className="font-mono text-[13px] leading-5 text-fg">
        <Inline text={toast.text} />
      </p>
    </div>
  );
}

/** The warehouse table agent events land in. */
export function SchemaSnippet() {
  if (!warehouse || !("columns" in warehouse)) return null;
  return (
    <div className="overflow-hidden rounded-card border border-hairline bg-raised font-mono text-[12px]">
      <p className="border-b border-hairline bg-sunken/60 px-4 py-2 text-fg">{warehouse.table}</p>
      <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 px-4 py-2.5">
        {warehouse.columns.map((column) => (
          <div key={column.name} className="contents">
            <dt className="py-1 text-fg-body">{column.name}</dt>
            <dd className="py-1 text-right text-fg-muted">{column.type}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Extras() {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {landing.how.extras.map((extra) => (
        <li key={extra.key} className="grid gap-6 rounded-panel border border-hairline bg-raised p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] sm:items-center sm:p-6">
          <div className="flex flex-col gap-2">
            <h3 className="type-h3 text-fg">{extra.title}</h3>
            <p className="text-[15px] leading-[1.6] text-fg-secondary">{extra.body}</p>
            <p className="type-label mt-2 text-fg-muted">{common.illustrative}</p>
          </div>
          {extra.key === "alerts" ? <AlertToast /> : <SchemaSnippet />}
        </li>
      ))}
    </ul>
  );
}
