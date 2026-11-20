"use client";

import { Tooltip as Primitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn";

/** Wrap an app once. Tooltips open after a short pause, then instantly while moving between them. */
export function TooltipProvider({ delayDuration = 350, skipDelayDuration = 250, ...props }: ComponentProps<typeof Primitive.Provider>) {
  return <Primitive.Provider delayDuration={delayDuration} skipDelayDuration={skipDelayDuration} {...props} />;
}

type TooltipProps = {
  /** The tooltip text. Keep it to a few words; tooltips never hold anything a user must read. */
  label: ReactNode;
  /** Optional shortcut, shown dimmed after the label. */
  shortcut?: string;
  children: ReactNode;
  side?: ComponentProps<typeof Primitive.Content>["side"];
  align?: ComponentProps<typeof Primitive.Content>["align"];
  className?: string;
};

/** Ink on paper, like a label printed on the page. */
export function Tooltip({ label, shortcut, children, side = "top", align = "center", className }: TooltipProps) {
  return (
    <Primitive.Root>
      <Primitive.Trigger asChild>{children}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={8}
          className={cn(
            "z-[60] flex max-w-64 items-center gap-2 rounded-[6px] bg-ink px-2 py-1 text-[12px] leading-4 text-paper",
            "origin-(--radix-tooltip-content-transform-origin) motion-safe:data-[state=delayed-open]:animate-menu-in",
            className,
          )}
        >
          {label}
          {shortcut ? <span className="font-mono text-[11px] text-mist">{shortcut}</span> : null}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
