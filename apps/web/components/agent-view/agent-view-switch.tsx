"use client";

import type { ReactNode } from "react";
import { useAgentView } from "./agent-view-context";
// Imported statically: the switch must render synchronously inside the view transition and
// before scroll restore. The content it renders is already in the client bundle.
import { AgentViewDocument } from "./agent-view-document";

/** Agent View replaces the page body; the nav stays. */
export function AgentViewSwitch({ children }: { children: ReactNode }) {
  const { view, switches } = useAgentView();
  return (
    // Browsers without view transitions get a plain fade (globals.css), never on first load.
    <div key={view} className={switches > 0 ? "agent-view-fallback" : undefined}>
      {view === "agent" ? <AgentViewDocument /> : children}
    </div>
  );
}
