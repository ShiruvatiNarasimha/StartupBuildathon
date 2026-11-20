"use client";

import { X } from "lucide-react";
import { Dialog as SheetPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import type { SectionTheme } from "./section";
import { cn } from "../lib/cn";

export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;
export const SheetClose = SheetPrimitive.Close;

type SheetContentProps = ComponentProps<typeof SheetPrimitive.Content> & {
  /** Accessible name for the close button. */
  closeLabel: string;
  surface?: SectionTheme;
};

/** A panel that drops in from the top of the viewport. Used for mobile navigation. */
export function SheetContent({ closeLabel, surface = "paper", className, children, ...props }: SheetContentProps) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay
        className={cn(
          "fixed inset-0 z-50 bg-ink/40",
          "data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out",
        )}
      />
      <SheetPrimitive.Content
        data-surface={surface}
        className={cn(
          "fixed inset-x-0 top-0 z-50 max-h-dvh overflow-y-auto border-b border-hairline bg-surface text-fg-body shadow-soft",
          "motion-safe:data-[state=open]:animate-sheet-in motion-safe:data-[state=closed]:animate-sheet-out",
          "motion-reduce:data-[state=open]:animate-fade-in motion-reduce:data-[state=closed]:animate-fade-out",
          className,
        )}
        {...props}
      >
        {children}
        <SheetPrimitive.Close
          className={cn(
            "absolute top-3 right-4 inline-flex size-10 items-center justify-center rounded-control text-fg-secondary",
            "transition-colors duration-(--dur-micro) hover:bg-fg/5 hover:text-fg",
          )}
        >
          <X aria-hidden strokeWidth={1.5} className="size-5" />
          <span className="sr-only">{closeLabel}</span>
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}

export function SheetTitle({ className, ...props }: ComponentProps<typeof SheetPrimitive.Title>) {
  return <SheetPrimitive.Title className={cn("type-eyebrow text-fg-secondary", className)} {...props} />;
}

export function SheetDescription({ className, ...props }: ComponentProps<typeof SheetPrimitive.Description>) {
  return <SheetPrimitive.Description className={cn("type-body text-fg-secondary", className)} {...props} />;
}
