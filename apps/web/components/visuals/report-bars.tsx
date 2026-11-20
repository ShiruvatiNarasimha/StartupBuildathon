"use client";

import { BrandMark } from "@ledgerline/ui/brand-mark";
import { cn } from "@ledgerline/ui/lib/cn";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ledgerline/ui/tabs";
import { AnimatePresence, m } from "motion/react";
import { useState } from "react";
import { landing, type ReportCategory } from "@/content/landing";
import { Inline } from "@/lib/inline";
import { dur, ease, transition } from "@/lib/motion";
import { AnimatedNumber } from "../motion/animated-number";

const { report } = landing;
const SWITCH_S = 0.4;

function Heading({ title, note }: { title: string; note: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <h3 className="text-[14px] font-medium text-fg">{title}</h3>
      <p className="text-[12px] text-fg-muted">{note}</p>
    </div>
  );
}

/**
 * Bars keep identity across tabs: "you" is one bar, the competitors are slots in rank order.
 * Switching tabs moves "you" to its new rank on the layout spring and resizes every bar.
 */
function PickShare({ category, switched }: { category: ReportCategory; switched: boolean }) {
  const vendors = [...category.vendors].sort((a, b) => b.share - a.share);
  const max = Math.max(...vendors.map((vendor) => vendor.share));
  let other = 0;
  const keyed = vendors.map((vendor) => ({ ...vendor, key: vendor.you ? "you" : `other-${other++}` }));

  return (
    <div className="flex flex-col gap-5">
      <Heading title={report.metricTitle} note={report.metricNote} />
      <ol className="flex flex-col gap-3">
        {keyed.map((vendor) => (
          <m.li key={vendor.key} layout="position" transition={transition.layout} className="grid grid-cols-[112px_minmax(0,1fr)_44px] items-center gap-x-3">
            <m.span
              key={vendor.name}
              initial={switched ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ duration: dur.base }}
              className={cn("truncate text-[14px]", vendor.you ? "font-medium text-fg" : "text-fg-secondary")}
            >
              {vendor.name}
              {vendor.you ? <span className="font-normal text-fg-muted"> {report.youSuffix}</span> : null}
            </m.span>
            <span aria-hidden className="h-5 overflow-hidden rounded-[4px] bg-sunken">
              <m.span
                className={cn("block h-full w-full origin-left rounded-[4px]", vendor.you ? "bg-fg" : "bg-fg/20")}
                initial={false}
                animate={{ scaleX: vendor.share / max }}
                transition={{ duration: SWITCH_S, ease: ease.out }}
              />
            </span>
            <span className={cn("text-right font-mono text-[13px] tabular-nums", vendor.you ? "text-fg" : "text-fg-secondary")}>
              <AnimatedNumber value={vendor.share} suffix="%" mode="follow" duration={SWITCH_S} />
            </span>
          </m.li>
        ))}
      </ol>
    </div>
  );
}

function SuccessWhenNamed({ category }: { category: ReportCategory }) {
  return (
    <div className="flex items-end justify-between gap-6 border-t border-hairline pt-5">
      <Heading title={report.successTitle} note={report.successNote} />
      <p className="type-number text-[2.5rem]! text-fg">
        <AnimatedNumber value={category.successWhenNamed} suffix="%" mode="follow" duration={SWITCH_S} />
      </p>
    </div>
  );
}

function Diagnosis({ category, switched }: { category: ReportCategory; switched: boolean }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.div
        key={category.id}
        initial={switched ? { opacity: 0 } : false}
        animate={{ opacity: 1, transition: { duration: dur.base / 2 } }}
        exit={{ opacity: 0, transition: { duration: dur.base / 2 } }}
        className="flex h-full flex-col gap-8"
      >
        <div className="flex flex-col gap-3">
          <h3 className="text-[14px] font-medium text-fg">{report.skippedTitle}</h3>
          <ol className="flex flex-col border-t border-hairline">
            {category.reasons.map((reason) => (
              <li key={reason.text} className="flex items-baseline justify-between gap-6 border-b border-hairline py-3">
                <span className="text-[14px] leading-[1.55] text-fg-body">
                  <Inline text={reason.text} />
                </span>
                <span className="shrink-0 font-mono text-[12px] text-fg tabular-nums">
                  {reason.pct}% <span className="text-fg-muted">{report.runsSuffix}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-auto flex flex-col gap-2.5 rounded-card border border-fg p-4">
          <h3 className="text-[12px] text-fg-secondary">{report.fixTitle}</h3>
          <p className="text-[16px] leading-[1.55] text-fg">
            <Inline text={category.fix} />
          </p>
        </div>
      </m.div>
    </AnimatePresence>
  );
}

/** A sample Agent Report, laid out as the document a customer receives. */
export function ReportPanel() {
  const [active, setActive] = useState<string>(report.categories[0]?.id ?? "");
  const [switched, setSwitched] = useState(false);
  const category = report.categories.find((c) => c.id === active) ?? report.categories[0];
  if (!category) return null;

  return (
    <div className="overflow-hidden rounded-panel border border-hairline bg-raised shadow-soft">
      <Tabs
        value={active}
        onValueChange={(value) => {
          setActive(value);
          setSwitched(true);
        }}
        className="gap-0"
      >
        {/* Document header */}
        <div className="flex flex-col gap-4 pt-5 sm:pt-7">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-5 sm:px-8">
            <div className="flex items-center gap-3">
              <BrandMark className="h-3.5 text-fg" />
              <p className="text-[15px] font-medium text-fg">
                {report.document.name}
                <span className="text-fg-muted"> · {category.label}</span>
              </p>
            </div>
            <p className="font-mono text-[11px] text-fg-muted">{report.document.meta.join(" · ")}</p>
          </div>
          <TabsList aria-label={report.tabsLabel} className="px-5 sm:px-8">
            {report.categories.map((c) => (
              <TabsTrigger key={c.id} value={c.id}>
                {c.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* One panel that follows the active tab, so its bars animate between categories. */}
        <TabsContent value={active} className="grid rounded-none lg:grid-cols-2">
          <div className="flex flex-col gap-6 p-5 sm:p-8">
            <PickShare category={category} switched={switched} />
            <SuccessWhenNamed category={category} />
          </div>
          <div className="border-t border-hairline p-5 sm:p-8 lg:border-t-0 lg:border-l">
            <Diagnosis category={category} switched={switched} />
          </div>
        </TabsContent>
      </Tabs>
      {/* Always visible, whatever the tab. */}
      <p className="border-t border-hairline bg-sunken/60 px-5 py-3 font-mono text-[11px] text-fg-muted sm:px-8">
        {report.label}
      </p>
    </div>
  );
}
