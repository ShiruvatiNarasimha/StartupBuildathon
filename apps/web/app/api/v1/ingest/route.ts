import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { AgentEventInputSchema } from "@ledgerline/core";
import { getBigQueryStatus, ingestEvent, listAccounts, listEvents } from "@ledgerline/db";

export const dynamic = "force-dynamic";

const BatchSchema = z.union([
  AgentEventInputSchema,
  z.object({ events: z.array(AgentEventInputSchema).min(1).max(100) }),
]);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const workspaceId = searchParams.get("workspaceId") ?? undefined;
  const surface = searchParams.get("surface") ?? undefined;
  const status = searchParams.get("status") ?? undefined;
  const limit = Number(searchParams.get("limit") ?? 80);

  return NextResponse.json({
    events: listEvents({ workspaceId, surface, status, limit }),
    accounts: listAccounts(workspaceId),
    bigQuery: getBigQueryStatus(),
  });
}

export async function POST(request: NextRequest) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = BatchSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid event payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const list = "events" in parsed.data ? parsed.data.events : [parsed.data];
  const stored = list.map((item) => ingestEvent(item));

  return NextResponse.json({ ingested: stored.length, events: stored }, { status: 201 });
}
