"use client";

import { Popover as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { floatingSurface } from "./dropdown-menu";
import { cn } from "../lib/cn";

export const Popover = Primitive.Root;
export const PopoverTrigger = Primitive.Trigger;
export const PopoverAnchor = Primitive.Anchor;
export const PopoverClose = Primitive.Close;

export function PopoverContent({ className, sideOffset = 6, align = "start", ...props }: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        sideOffset={sideOffset}
        align={align}
        className={cn(floatingSurface, "origin-(--radix-popover-content-transform-origin)", className)}
        {...props}
      />
    </Primitive.Portal>
  );
}
