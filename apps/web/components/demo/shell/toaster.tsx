"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { demoCopy } from "@/content/demo/copy";
import { useDemo, type Toast } from "@/lib/demo/store";

const LIFETIME_MS = 6000;

function ToastCard({ toast }: { toast: Toast }) {
  const { dismiss } = useDemo();

  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), LIFETIME_MS);
    return () => window.clearTimeout(timer);
  }, [toast.id, dismiss]);

  return (
    <li
      data-surface="ink"
      className="pointer-events-auto relative flex w-[min(calc(100vw-2rem),22rem)] flex-col gap-1 rounded-card bg-surface py-3 pr-10 pl-4 text-fg-body shadow-soft motion-safe:animate-menu-in"
    >
      <p className="text-[13px] font-medium text-fg">{toast.title}</p>
      {toast.body ? <p className="text-[12.5px] leading-[1.45] text-fg-secondary">{toast.body}</p> : null}
      {toast.href && toast.action ? (
        <Link href={toast.href} onClick={() => dismiss(toast.id)} className="mt-1 w-fit text-[12.5px] font-medium text-fg underline decoration-fg/30 underline-offset-4 hover:decoration-fg">
          {toast.action}
        </Link>
      ) : null}
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        aria-label={demoCopy.toasts.close}
        className="absolute top-2 right-2 inline-flex size-7 items-center justify-center rounded-[6px] text-fg-muted transition-colors hover:bg-fg/10 hover:text-fg"
      >
        <X aria-hidden strokeWidth={1.5} className="size-3.5" />
      </button>
    </li>
  );
}

/** Confirmations for things the visitor did. Bottom right, ink on paper, gone in six seconds. */
export function Toaster() {
  const { state } = useDemo();
  return (
    <ol aria-live="polite" className="pointer-events-none fixed right-4 bottom-4 z-[70] flex flex-col items-end gap-2">
      {state.toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </ol>
  );
}
