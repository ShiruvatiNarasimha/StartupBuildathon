import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { AgentReportRecord } from "@ledgerline/core";
import {
  getBigQueryStatus,
  getEventBus,
  getPostboxPatches,
  listReports,
  saveReport,
} from "@ledgerline/db";
import { executeAgentReportAudit, isGeminiConfigured, LAB_AGENT_MODEL, LAB_DIAGNOSIS_MODEL } from "@ledgerline/lab";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const CreateReportSchema = z.object({
  targetKind: z.enum(["external", "postbox-live"]).default("external"),
  targetUrl: z.string().url().optional(),
  productName: z.string().min(1).max(80).optional(),
  category: z.string().min(1).max(80).default("Email & messaging"),
  baselineReportId: z.string().nullable().optional(),
});

function inferProductName(urlStr: string): string {
  try {
    const host = new URL(urlStr).hostname.replace(/^(www|docs|developers|api)\./i, "");
    const base = host.split(".")[0] ?? "Product";
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return "Product";
  }
}

export function GET() {
  return NextResponse.json({
    geminiConfigured: isGeminiConfigured(),
    models: { agent: LAB_AGENT_MODEL, diagnosis: LAB_DIAGNOSIS_MODEL },
    bigQuery: getBigQueryStatus(),
    patches: getPostboxPatches(),
    reports: listReports(25),
  });
}

export async function POST(request: NextRequest) {
  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY=your_key to apps/web/.env.local and restart the dev server.",
        code: "MISSING_GEMINI_API_KEY",
      },
      { status: 503 },
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = CreateReportSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid audit parameters", issues: parsed.error.issues }, { status: 400 });
  }

  const { targetKind, category, baselineReportId } = parsed.data;
  const origin = request.nextUrl.origin;
  const sandboxBaseUrl = `${origin}/api/sandbox/postbox`;

  if (targetKind === "external" && !parsed.data.targetUrl) {
    return NextResponse.json({ error: "targetUrl is required for external audits" }, { status: 400 });
  }

  const targetUrl =
    targetKind === "postbox-live" ? `${sandboxBaseUrl}/docs/quickstart.md` : parsed.data.targetUrl!;
  const productName =
    targetKind === "postbox-live"
      ? "Postbox Live"
      : parsed.data.productName?.trim() || inferProductName(targetUrl);

  const activePatches =
    targetKind === "postbox-live"
      ? getPostboxPatches()
          .filter((p) => p.enabled)
          .map((p) => p.patchId)
      : [];

  const reportId = `rep_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const initialReport: AgentReportRecord = {
    id: reportId,
    targetUrl,
    productName,
    category,
    targetKind,
    status: "queued",
    createdAt: new Date().toISOString(),
    completedAt: null,
    modelsUsed: [LAB_AGENT_MODEL, LAB_DIAGNOSIS_MODEL],
    activePatches,
    probe: null,
    efficacy: null,
    propensity: null,
    propensityBreakdown: [],
    medianTurns: null,
    medianTokens: null,
    medianDurationMs: null,
    wastedRequestsPerTask: null,
    trials: [],
    clusters: [],
    fixes: [],
    executiveSummary: null,
    errorMessage: null,
    baselineReportId: baselineReportId ?? null,
  };

  saveReport(initialReport);

  // Run the real Google AI audit asynchronously while streaming progress over SSE and persisting every step.
  let latestStatus = initialReport.status;
  void executeAgentReportAudit({
    report: initialReport,
    sandboxBaseUrl,
    activePatches,
    onUpdate: (updated) => {
      latestStatus = updated.status;
      saveReport(updated);
    },
    onProgress: (message, trial) => {
      getEventBus().emit({
        kind: "report_progress",
        reportId,
        status: latestStatus,
        message,
        trial,
      });
    },
  });

  return NextResponse.json({ report: initialReport }, { status: 202 });
}
