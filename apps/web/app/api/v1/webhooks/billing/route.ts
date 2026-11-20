import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { ingestEvent, listAccounts } from "@ledgerline/db";

export const dynamic = "force-dynamic";

const PLAN_PRICES_CENTS: Record<string, number> = {
  Pro: 2000,
  Scale: 9000,
  Business: 20000,
};

const BillingWebhookSchema = z.object({
  workspaceId: z.string().min(1).default("postbox-live"),
  accountId: z.string().min(1),
  eventType: z.enum(["invoice.paid", "customer.subscription.created"]).default("invoice.paid"),
  plan: z.enum(["Pro", "Scale", "Business", "Custom"]).default("Scale"),
  amountCents: z.number().int().positive().optional(),
});

/**
 * Billing & Revenue Attribution Webhook (Stripe-compatible shape).
 * Joins incoming subscription revenue to the account's first-touch agent attribution.
 */
export async function POST(request: NextRequest) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = BillingWebhookSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid billing webhook payload", issues: parsed.error.issues }, { status: 400 });
  }

  const { workspaceId, accountId, eventType, plan } = parsed.data;
  const amountCents = parsed.data.amountCents ?? PLAN_PRICES_CENTS[plan] ?? 9000;

  // Preserve first-touch agent attribution from account creation!
  const existing = listAccounts(workspaceId).find((a) => a.accountId === accountId);
  const originAgent = existing?.originAgent ?? "claude-code";
  const originMethod = existing?.originMethod ?? "user-agent+sdk";
  const originConfidence = existing?.originConfidence ?? 0.95;

  const event = ingestEvent({
    workspaceId,
    source: "production",
    surface: "billing",
    agentFamily: originAgent,
    harness: "stripe-webhook",
    idMethod: originMethod,
    confidence: originConfidence,
    accountId,
    step: "paid",
    endpointOrTool: `webhook ${eventType} (${plan})`,
    method: "POST",
    statusCode: "200",
    revenueCents: amountCents,
    latencyMs: 12,
    tokensUsed: 0,
    metadata: { plan, eventType, attributedToFirstTouchAgent: Boolean(existing) },
  });

  const updated = listAccounts(workspaceId).find((a) => a.accountId === accountId);

  return NextResponse.json(
    {
      attributed: true,
      event,
      account: updated ?? null,
    },
    { status: 201 },
  );
}
