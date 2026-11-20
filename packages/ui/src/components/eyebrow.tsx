import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/** A small mono label in sentence case. Never an uppercase tracked "eyebrow". */
export function Eyebrow({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("type-label text-fg-muted", className)} {...props} />;
}
