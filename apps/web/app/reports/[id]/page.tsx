import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { evaluateLift } from "@ledgerline/core";
import { getPostboxPatches, getReport } from "@ledgerline/db";
import { ReportDetailView } from "@/components/live-lab/report-detail-view";

export const dynamic = "force-dynamic";

export async function generateMetadata(context: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await context.params;
  const report = getReport(id);
  return {
    title: report ? `${report.productName} Agent Report · Opusgen` : "Agent Report · Opusgen",
  };
}

export default async function ReportDetailPage(context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const report = getReport(id);
  if (!report) notFound();

  const baseline = report.baselineReportId ? getReport(report.baselineReportId) : null;
  const lift =
    baseline?.efficacy && report.efficacy ? evaluateLift(baseline.efficacy, report.efficacy) : null;

  return (
    <ReportDetailView
      initial={{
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
      }}
    />
  );
}
