"use client";

import { X } from "lucide-react";
import { ANNOUNCEMENT_KEY } from "@/lib/announcement";

export function DismissAnnouncement({ label }: { label: string }) {
  function dismiss() {
    try {
      localStorage.setItem(ANNOUNCEMENT_KEY, "1");
    } catch {
      // Storage can be blocked. The bar still hides for this page view.
    }
    document.documentElement.dataset.announcement = "dismissed";
    document.getElementById("main")?.focus({ preventScroll: true });
  }

  return (
    <button
      type="button"
      onClick={dismiss}
      aria-label={label}
      className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-control text-fg-secondary transition-colors duration-(--dur-micro) hover:bg-fg/5 hover:text-fg"
    >
      <X aria-hidden strokeWidth={1.5} className="size-4" />
    </button>
  );
}
