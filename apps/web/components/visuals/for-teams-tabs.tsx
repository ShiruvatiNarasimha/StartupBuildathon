"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ledgerline/ui/tabs";
import { m } from "motion/react";
import { useState } from "react";
import { landing } from "@/content/landing";
import { transition } from "@/lib/motion";

const { forTeams } = landing;

export function ForTeamsTabs() {
  const [active, setActive] = useState<string>(forTeams.tabs[0]?.id ?? "");
  return (
    <Tabs value={active} onValueChange={setActive} className="gap-10">
      <TabsList aria-label={forTeams.tabsLabel}>
        {forTeams.tabs.map((tab) => (
          // The CSS underline is replaced by one indicator that slides between tabs.
          <TabsTrigger key={tab.id} value={tab.id} className="after:hidden">
            {tab.label}
            {tab.id === active ? (
              <m.span
                layoutId="for-teams-indicator"
                aria-hidden
                transition={transition.layout}
                className="absolute inset-x-0 -bottom-px h-0.5 bg-signal"
              />
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>
      {forTeams.tabs.map((tab) => (
        <TabsContent
          key={tab.id}
          value={tab.id}
          className="grid min-h-[220px] gap-x-6 gap-y-8 motion-safe:animate-[fade-only_200ms_var(--ease-out)] lg:grid-cols-12"
        >
          <h3 className="type-h2 max-w-[18ch] text-fg lg:col-span-6">{tab.headline}</h3>
          {tab.bullets.length > 0 ? (
            <ul className="flex flex-col border-t border-hairline lg:col-span-5 lg:col-start-8">
              {tab.bullets.map((bullet) => (
                <li key={bullet} className="flex items-center gap-4 border-b border-hairline py-4">
                  <span aria-hidden className="h-px w-4 shrink-0 bg-signal" />
                  <span className="type-body-l text-fg">{bullet}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </TabsContent>
      ))}
    </Tabs>
  );
}
