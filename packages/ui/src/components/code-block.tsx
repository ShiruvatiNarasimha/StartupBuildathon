import type { CSSProperties, ReactNode } from "react";
import { CopyButton } from "./copy-button";
import { cn } from "../lib/cn";

type CodeBlockProps = {
  /** Pre-rendered Shiki HTML. Highlighting happens on the server at build time. */
  html: string;
  /** The raw source, for the copy button. */
  code: string;
  /** Shown in the header, usually the file name. */
  label?: ReactNode;
  copyLabel: string;
  copiedLabel: string;
  className?: string;
  style?: CSSProperties;
};

export function CodeBlock({ html, code, label, copyLabel, copiedLabel, className, style }: CodeBlockProps) {
  return (
    <div
      data-surface="ink"
      style={style}
      className={cn("overflow-hidden rounded-card border border-hairline bg-surface text-fg", className)}
    >
      <div className="flex h-11 items-center justify-between gap-4 border-b border-hairline pr-1 pl-4">
        <span className="truncate font-mono text-xs text-fg-secondary">{label}</span>
        <CopyButton text={code} label={copyLabel} copiedLabel={copiedLabel} />
      </div>
      <div
        className="type-data [&_pre]:overflow-x-auto [&_pre]:p-5 [&_pre]:-outline-offset-2"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
