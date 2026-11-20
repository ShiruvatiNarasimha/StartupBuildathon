import { NextResponse } from "next/server";
import { evaluateLift } from "@ledgerline/core";
import { getPostboxPatches, getReport } from "@ledgerline/db";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const report = getReport(id);
  if (!report) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  const baseline = report.baselineReportId ? getReport(report.baselineReportId) : null;
  const lift =
    baseline?.efficacy && report.efficacy ? evaluateLift(baseline.efficacy, report.efficacy) : null;

  return NextResponse.json({
    report,
    baseline: baseline
      ? {
          id: baseline.id,
          efficacy: baseline.efficacy,
          activePatches: baseline.activePatches,
          createdAt: baseline.createdAt,
        }
      : null,
    lift,
    patches: report.targetKind === "postbox-live" ? getPostboxPatches() : [],
  });
}
