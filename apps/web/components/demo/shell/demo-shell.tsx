"use client";

import { TooltipProvider } from "@ledgerline/ui/tooltip";
import type { ReactNode } from "react";
import { DemoProvider } from "@/lib/demo/store";
import { DemoBanner } from "./banner";
import { CommandPalette } from "./command-palette";
import { ShellProvider } from "./shell-context";
import { Sidebar } from "./sidebar";
import { Toaster } from "./toaster";

/**
 * The app frame: the demo banner across the top, the sidebar on paper, and the page on a white
 * panel inset beside it. Only the page scrolls, like a real app.
 */
export function DemoShell({ children }: { children: ReactNode }) {
  return (
    <DemoProvider>
      <ShellProvider>
        <TooltipProvider>
          <div data-surface="paper" className="flex h-dvh flex-col overflow-hidden bg-surface text-fg-body">
            <DemoBanner />
            <div className="flex min-h-0 flex-1">
              <Sidebar className="hidden w-60 shrink-0 lg:flex" />
              <div className="flex min-w-0 flex-1 flex-col lg:py-2 lg:pr-2">
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-raised lg:rounded-panel lg:border lg:border-hairline">
                  <main id="main" tabIndex={-1} className="relative min-h-0 flex-1 overflow-y-auto outline-none">
                    {children}
                  </main>
                </div>
              </div>
            </div>
          </div>
          <CommandPalette />
          <Toaster />
        </TooltipProvider>
      </ShellProvider>
    </DemoProvider>
  );
}
