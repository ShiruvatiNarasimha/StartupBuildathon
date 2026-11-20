"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "../lib/cn";

const CONFIRM_MS = 1500;

async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older mobile browsers and plain-http previews have no async clipboard.
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  }
}

type CopyButtonProps = {
  text: string;
  label: string;
  copiedLabel: string;
  className?: string;
};

export function CopyButton({ text, label, copiedLabel, className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    if (!(await writeClipboard(text))) return;
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), CONFIRM_MS);
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        data-copied={copied || undefined}
        className={cn(
          "group relative inline-flex size-9 items-center justify-center rounded-control text-fg-secondary",
          "transition-colors duration-(--dur-micro) ease-out hover:bg-fg/5 hover:text-fg",
          className,
        )}
      >
        <Copy
          aria-hidden
          strokeWidth={1.5}
          className="size-4 transition-opacity duration-(--dur-micro) group-data-copied:opacity-0"
        />
        <Check
          aria-hidden
          strokeWidth={1.5}
          className="absolute size-4 text-accent opacity-0 transition-opacity duration-(--dur-micro) group-data-copied:opacity-100"
        />
        <span className="sr-only">{label}</span>
      </button>
      <span role="status" className="sr-only">
        {copied ? copiedLabel : ""}
      </span>
    </>
  );
}
