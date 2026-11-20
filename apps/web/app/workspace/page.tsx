import type { Metadata } from "next";
import { getBigQueryStatus, getPostboxPatches, getWorkspaceMetrics, listAccounts, listEvents, listJourneys } from "@ledgerline/db";
import { LiveWorkspace } from "@/components/live-lab/live-workspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Workspace · Opusgen",
  description: "Real-time AI agent telemetry, first-touch account attribution, and Agent-Sourced MRR.",
};

export default function WorkspacePage() {
  const initial = {
    metrics: getWorkspaceMetrics("postbox-live"),
    accounts: listAccounts("postbox-live"),
    journeys: listJourneys("postbox-live"),
    recentEvents: listEvents({ workspaceId: "postbox-live", limit: 40 }),
    patches: getPostboxPatches(),
    bigQuery: getBigQueryStatus(),
  };

  return <LiveWorkspace initial={initial} />;
}
