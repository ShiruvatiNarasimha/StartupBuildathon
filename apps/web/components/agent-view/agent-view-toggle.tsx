"use client";

import { SegmentedToggle } from "@ledgerline/ui/segmented-toggle";
import type { ReactNode } from "react";
import { landing } from "@/content/landing";
import { useAgentView, type View } from "./agent-view-context";

const { agentView } = landing.nav;

export function AgentViewToggle() {
  const { view, setView } = useAgentView();
  return (
    <SegmentedToggle<View>
      label={agentView.label}
      value={view}
      onValueChange={setView}
      options={agentView.options}
    />
  );
}

/** The footer's Agent View control: switches the view and opens the document at its top. */
export function TryAgentView({ text, className, children }: { text: string; className?: string; children?: ReactNode }) {
  const { setView } = useAgentView();
  return (
    <button type="button" className={className} onClick={() => setView("agent", { toTop: true })}>
      {text}
      {children}
    </button>
  );
}
