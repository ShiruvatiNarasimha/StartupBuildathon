"use client";

import { Switch as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/** On is ink, off is a hairline track. */
export function Switch({ className, ...props }: ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root
      className={cn(
        "relative inline-flex h-5 w-8 shrink-0 items-center rounded-full bg-hairline-strong transition-colors duration-(--dur-micro) ease-out",
        "data-[state=checked]:bg-fg disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <Primitive.Thumb
        className={cn(
          "block size-4 translate-x-0.5 rounded-full bg-raised shadow-[0_1px_2px_rgb(0_0_0/0.18)]",
          "transition-transform duration-(--dur-micro) ease-out data-[state=checked]:translate-x-3.5",
        )}
      />
    </Primitive.Root>
  );
}
