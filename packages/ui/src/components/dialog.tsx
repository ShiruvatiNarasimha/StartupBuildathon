"use client";

import { Dialog as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

export const Dialog = Primitive.Root;
export const DialogTrigger = Primitive.Trigger;
export const DialogClose = Primitive.Close;

type DialogContentProps = ComponentProps<typeof Primitive.Content> & {
  /** "center": a confirm or form dialog. "top": a command palette, a fixed distance from the top. */
  position?: "center" | "top";
};

export function DialogContent({ position = "center", className, children, ...props }: DialogContentProps) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className="fixed inset-0 z-50 bg-ink/25 data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out" />
      <Primitive.Content
        data-surface="paper"
        className={cn(
          "fixed left-1/2 z-50 w-[min(calc(100vw-2rem),28rem)] -translate-x-1/2 rounded-panel border border-hairline bg-raised text-fg-body shadow-soft outline-none",
          "motion-safe:data-[state=open]:animate-dialog-in data-[state=closed]:animate-dialog-out",
          position === "center" ? "top-1/2 -translate-y-1/2" : "top-[12vh]",
          className,
        )}
        {...props}
      >
        {children}
      </Primitive.Content>
    </Primitive.Portal>
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof Primitive.Title>) {
  return <Primitive.Title className={cn("text-[15px] font-medium text-fg", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: ComponentProps<typeof Primitive.Description>) {
  return <Primitive.Description className={cn("text-[13px] leading-5 text-fg-secondary", className)} {...props} />;
}
