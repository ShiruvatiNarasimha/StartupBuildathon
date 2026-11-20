"use client";

import { ChevronDown } from "lucide-react";
import { Accordion as AccordionPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

export function Accordion(props: ComponentProps<typeof AccordionPrimitive.Root>) {
  return <AccordionPrimitive.Root {...props} />;
}

export function AccordionItem({ className, ...props }: ComponentProps<typeof AccordionPrimitive.Item>) {
  return <AccordionPrimitive.Item className={cn("border-b border-hairline", className)} {...props} />;
}

type AccordionTriggerProps = ComponentProps<typeof AccordionPrimitive.Trigger> & {
  /** Heading level wrapping the trigger, so the FAQ keeps a real outline. */
  headingLevel?: "h3" | "h4";
};

export function AccordionTrigger({ headingLevel = "h3", className, children, ...props }: AccordionTriggerProps) {
  const Heading = headingLevel;
  return (
    <AccordionPrimitive.Header asChild>
      <Heading className="flex">
        <AccordionPrimitive.Trigger
          className={cn(
            "group flex flex-1 items-start justify-between gap-6 rounded-control py-5 text-left font-sans text-[17px] leading-6 font-medium text-fg",
            "disabled:pointer-events-none disabled:opacity-50",
            className,
          )}
          {...props}
        >
          {children}
          <ChevronDown
            aria-hidden
            strokeWidth={1.5}
            className={cn(
              "mt-0.5 size-5 shrink-0 text-fg-muted transition-transform duration-250 ease-out",
              "group-hover:text-fg group-data-[state=open]:rotate-180",
            )}
          />
        </AccordionPrimitive.Trigger>
      </Heading>
    </AccordionPrimitive.Header>
  );
}

export function AccordionContent({ className, children, ...props }: ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      className={cn(
        "overflow-hidden",
        "motion-safe:data-[state=closed]:animate-accordion-up motion-safe:data-[state=open]:animate-accordion-down",
      )}
      {...props}
    >
      <div className={cn("type-body max-w-[62ch] pr-10 pb-6 text-fg-secondary", className)}>{children}</div>
    </AccordionPrimitive.Content>
  );
}
