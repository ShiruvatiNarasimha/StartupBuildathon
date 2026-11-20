"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import type { AgentReportRecord } from "@ledgerline/core";
import { getEventBus, saveReport } from "@ledgerline/db";
import { executeAgentReportAudit, isGeminiConfigured, LAB_AGENT_MODEL, LAB_DIAGNOSIS_MODEL } from "@ledgerline/lab";
import { landing } from "@/content/landing";
import { allowRequest } from "@/lib/rate-limit";

const { getReport } = landing;
const { errors } = getReport;

const schema = z.object({
  email: z.email({ error: errors.email }).max(254, { error: errors.email }),
  url: z
    .url({ protocol: /^https?$/, error: errors.url })
    .max(2048, { error: errors.url }),
  category: z.enum(getReport.fields.category.options, { error: errors.category }),
});

type Field = keyof z.infer<typeof schema>;

export type ReportFormState = {
  status: "idle" | "invalid" | "error" | "success";
  message?: string;
  reportId?: string;
  fieldErrors?: Partial<Record<Field, string>>;
  /** Echoed back so a server-rendered (no-JavaScript) retry keeps what was typed. */
  values?: Partial<Record<Field, string>>;
};

const text = (data: FormData, key: string) => {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
};

export async function requestReport(_previous: ReportFormState, data: FormData): Promise<ReportFormState> {
  const values = { email: text(data, "email"), url: text(data, "url"), category: text(data, "category") };

  // Honeypot: people never see this field. Pretend success so bots learn nothing.
  if (text(data, "website")) return { status: "success" };

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: ReportFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as Field;
      fieldErrors[field] ??= issue.message;
    }
    return { status: "invalid", message: errors.summary, fieldErrors, values };
  }

  const requestHeaders = await headers();
  const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || "unknown";
  if (!allowRequest(ip)) return { status: "error", message: errors.rateLimited, values };

  const payload = {
    type: "agent_report_request",
    submittedAt: new Date().toISOString(),
    ...parsed.data,
  };

  const webhook = process.env.REPORT_WEBHOOK_URL;
  if (!webhook) {
    // Local development without a webhook: log and succeed. In production, fail loudly.
    if (process.env.VERCEL_ENV === "production") {
      console.error(JSON.stringify({ event: "report_request_failed", reason: "REPORT_WEBHOOK_URL is not set" }));
      return { status: "error", message: errors.server, values };
    }
    console.log(JSON.stringify({ event: "report_request", ...payload }));
  } else {
    try {
      const response = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`Webhook responded ${response.status}`);
    } catch (error) {
      console.error(JSON.stringify({ event: "report_request_failed", reason: String(error) }));
      return { status: "error", message: errors.server, values };
    }
  }

  // Launch a real live Gemini Agent Report right away for non-placeholder URLs.
  let reportId: string | undefined;
  const hostname = new URL(parsed.data.url).hostname.toLowerCase();
  const isSyntheticTestHost = hostname === "example.com" || hostname.endsWith(".example.com");
  if (isGeminiConfigured() && !isSyntheticTestHost) {
    reportId = `rep_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const cleanHost = hostname.replace(/^(www|docs|developers|api)\./i, "");
    const base = cleanHost.split(".")[0] ?? "Product";
    const productName = base.charAt(0).toUpperCase() + base.slice(1);
    const initialReport: AgentReportRecord = {
      id: reportId,
      targetUrl: parsed.data.url,
      productName,
      category: parsed.data.category,
      targetKind: "external",
      status: "queued",
      createdAt: new Date().toISOString(),
      completedAt: null,
      modelsUsed: [LAB_AGENT_MODEL, LAB_DIAGNOSIS_MODEL],
      activePatches: [],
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
      baselineReportId: null,
    };
    saveReport(initialReport);
    let latestStatus = initialReport.status;
    void executeAgentReportAudit({
      report: initialReport,
      onUpdate: (updated) => {
        latestStatus = updated.status;
        saveReport(updated);
      },
      onProgress: (message, trial) => {
        getEventBus().emit({
          kind: "report_progress",
          reportId: reportId!,
          status: latestStatus,
          message,
          trial,
        });
      },
    });
  }

  return { status: "success", reportId };
}
