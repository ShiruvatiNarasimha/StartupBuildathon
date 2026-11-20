import { landing } from "@/content/landing";

const { toast } = landing.product.cards.alerts;

export function AlertToast() {
  return (
    <div
      data-surface="ink"
      className="flex flex-col gap-2 rounded-card bg-surface p-4 text-fg-body motion-safe:group-hover/bento:animate-[bento-rise_600ms_var(--ease-out)_both]"
    >
      <div className="flex items-center justify-between font-mono text-[11px] text-fg-secondary">
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-1.5 rounded-full bg-signal" />
          {toast.kind}
        </span>
        <span className="tabular-nums">{toast.time}</span>
      </div>
      <p className="font-mono text-[13px] leading-5 text-fg">{toast.text}</p>
    </div>
  );
}
