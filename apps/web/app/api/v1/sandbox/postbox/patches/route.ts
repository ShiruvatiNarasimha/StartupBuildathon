import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { POSTBOX_PATCH_IDS } from "@ledgerline/core";
import { getPostboxPatches, setPostboxPatch } from "@ledgerline/db";

export const dynamic = "force-dynamic";

const PatchBodySchema = z.object({
  patchId: z.enum(POSTBOX_PATCH_IDS),
  enabled: z.boolean(),
});

export function GET() {
  return NextResponse.json({ patches: getPostboxPatches() });
}

export async function PATCH(request: NextRequest) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = PatchBodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid patch request", issues: parsed.error.issues }, { status: 400 });
  }

  const patches = setPostboxPatch(parsed.data.patchId, parsed.data.enabled);
  return NextResponse.json({ patches });
}
