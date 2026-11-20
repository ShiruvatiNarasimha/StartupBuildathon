"use client";

import { Tabs as TabsPrimitive } from "radix-ui";
import { createContext, useContext, type ComponentProps } from "react";
import { cn } from "../lib/cn";

type TabsVariant = "underline" | "segmented";

const VariantContext = createContext<TabsVariant>("underline");

export function Tabs({ className, ...props }: ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root className={cn("flex flex-col gap-6", className)} {...props} />;
}

type TabsListProps = ComponentProps<typeof TabsPrimitive.List> & { variant?: TabsVariant };

export function TabsList({ variant = "underline", className, ...props }: TabsListProps) {
  return (
    <VariantContext.Provider value={variant}>
      <TabsPrimitive.List
        data-variant={variant}
        className={cn(
          // The rule is an inset shadow, not a border, so the active underline can sit on it
          // without being clipped by the horizontal scroll container.
          variant === "underline" && "flex gap-6 overflow-x-auto shadow-[inset_0_-1px_0_var(--hairline)]",
          variant === "segmented" && "inline-flex w-fit gap-0.5 rounded-control bg-sunken p-0.5",
          className,
        )}
        {...props}
      />
    </VariantContext.Provider>
  );
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  const variant = useContext(VariantContext);
  return (
    <TabsPrimitive.Trigger
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-fg-secondary",
        "transition-colors duration-(--dur-micro) ease-out hover:text-fg data-[state=active]:text-fg",
        "disabled:pointer-events-none disabled:opacity-50",
        variant === "underline" && [
          // The list scrolls horizontally on small screens, which would clip an outset focus ring.
          "relative h-10 rounded-[6px] font-sans text-sm font-medium focus-visible:-outline-offset-2",
          "after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-fg after:opacity-0",
          "after:transition-opacity after:duration-(--dur-base) data-[state=active]:after:opacity-100",
        ],
        variant === "segmented" && [
          "h-7 rounded-[6px] px-2.5 font-mono text-xs",
          "data-[state=active]:bg-raised data-[state=active]:shadow-[0_0_0_1px_var(--hairline),0_1px_2px_rgb(0_0_0/0.06)]",
        ],
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn("rounded-control", className)} {...props} />;
}
