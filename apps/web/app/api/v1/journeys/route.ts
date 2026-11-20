import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { listEventsForAccount, listJourneys, saveJourney } from "@ledgerline/db";
import { classifyStitchedJourney, isGeminiConfigured } from "@ledgerline/lab";

export const dynamic = "force-dynamic";

const ClassifySchema = z.object({
  accountId: z.string().min(1),
  workspaceId: z.string().min(1).default("postbox-live"),
});

export function GET(request: NextRequest) {
  const workspaceId = request.nextUrl.searchParams.get("workspaceId") ?? undefined;
  return NextResponse.json({ journeys: listJourneys(workspaceId) });
}

export async function POST(request: NextRequest) {
  if (!isGeminiConfigured()) {
    return NextResponse.json({ error: "GEMINI_API_KEY is not configured." }, { status: 503 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ClassifySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }

  const events = listEventsForAccount(parsed.data.accountId);
  if (events.length === 0) {
    return NextResponse.json({ error: "No events found for this account." }, { status: 404 });
  }

  const classified = await classifyStitchedJourney(parsed.data.accountId, events);
  const stored = saveJourney({
    ...classified,
    workspaceId: parsed.data.workspaceId,
  });

  return NextResponse.json({ journey: stored }, { status: 201 });
}
