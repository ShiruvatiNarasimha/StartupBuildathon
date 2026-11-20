import { NextResponse } from "next/server";
import { getBigQueryStatus, getPostboxPatches, getWorkspaceMetrics, listAccounts, listEvents, listJourneys, listReports } from "@ledgerline/db";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return NextResponse.json({
    metrics: getWorkspaceMetrics(id),
    accounts: listAccounts(id),
    journeys: listJourneys(id),
    recentEvents: listEvents({ workspaceId: id, limit: 40 }),
    patches: id === "postbox-live" ? getPostboxPatches() : [],
    reports: listReports(15),
    bigQuery: getBigQueryStatus(),
  });
}
