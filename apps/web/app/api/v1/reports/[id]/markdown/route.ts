import { NextResponse } from "next/server";
import { evaluateLift } from "@ledgerline/core";
import { getReport } from "@ledgerline/db";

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
  const lift = baseline?.efficacy && report.efficacy ? evaluateLift(baseline.efficacy, report.efficacy) : null;

  const lines: string[] = [
    `# Opusgen Agent Experience Report — ${report.productName}`,
    "",
    `- **Report ID:** \`${report.id}\``,
    `- **Target URL:** ${report.targetUrl}`,
    `- **Category:** ${report.category}`,
    `- **Models Used:** ${report.modelsUsed.join(", ")}`,
    `- **Generated At:** ${report.completedAt ?? report.createdAt}`,
    "",
  ];

  if (report.executiveSummary) {
    lines.push("## Executive Summary", "", report.executiveSummary, "");
  }

  if (baseline && lift && report.efficacy && baseline.efficacy) {
    lines.push(
      "## Verified Lab Lift",
      "",
      `- **Baseline (${baseline.id}):** ${baseline.efficacy.rate}% (95% CI: ${baseline.efficacy.low}%–${baseline.efficacy.high}%)`,
      `- **After Fix (${report.id}):** ${report.efficacy.rate}% (95% CI: ${report.efficacy.low}%–${report.efficacy.high}%)`,
      `- **Lift:** ${lift.liftPts >= 0 ? `+${lift.liftPts}` : lift.liftPts} pts (z = ${lift.zScore}, significant = ${lift.significant})`,
      "",
    );
  }

  lines.push("## Key Metrics", "");
  if (report.efficacy) {
    lines.push(
      `- **Efficacy (Task Success):** ${report.efficacy.rate}% (${report.efficacy.successes}/${report.efficacy.trials} passed, 95% CI: ${report.efficacy.low}%–${report.efficacy.high}%)`,
    );
  }
  if (report.propensity) {
    lines.push(
      `- **Propensity (Pick Rate):** ${report.propensity.rate}% (${report.propensity.successes}/${report.propensity.trials} picks, 95% CI: ${report.propensity.low}%–${report.propensity.high}%)`,
    );
  }
  if (report.medianTurns !== null) lines.push(`- **Median Turns:** ${report.medianTurns}`);
  if (report.medianTokens !== null) lines.push(`- **Median Tokens:** ${report.medianTokens.toLocaleString()}`);
  if (report.wastedRequestsPerTask !== null) {
    lines.push(`- **Wasted Requests / Task:** ${report.wastedRequestsPerTask}`);
  }
  lines.push("");

  if (report.propensityBreakdown.length > 0) {
    lines.push("## Unbranded Category Pick Share", "", "| Vendor | Picks | Share |", "| --- | ---: | ---: |");
    for (const row of report.propensityBreakdown) {
      lines.push(`| ${row.vendor}${row.isTarget ? " (target)" : ""} | ${row.picks} | ${row.sharePct}% |`);
    }
    lines.push("");
  }

  if (report.probe) {
    lines.push(
      "## Surface & Discoverability Probe",
      "",
      "| Check | Status | Est. Tokens | Latency | Finding |",
      "| --- | --- | ---: | ---: | --- |",
    );
    for (const c of report.probe.checks) {
      lines.push(`| ${c.label} | ${c.status ?? "ERR"} | ${c.estimatedTokens} | ${c.latencyMs}ms | ${c.note} |`);
    }
    lines.push("");
  }

  if (report.clusters.length > 0) {
    lines.push("## Diagnosed Failure Clusters", "");
    for (const cl of report.clusters) {
      lines.push(
        `### ${cl.title} (${cl.severity}, ${cl.pct}%)`,
        `- **Artifact:** \`${cl.artifact}\``,
        `- **Root Cause:** ${cl.rootCause}`,
        `- **Recommended Fix:** ${cl.recommendedFix}`,
        "",
      );
    }
  }

  if (report.fixes.length > 0) {
    lines.push("## Generated Unified Diffs", "");
    for (const fix of report.fixes) {
      lines.push(
        `### ${fix.title} (\`${fix.filePath}\`, est. +${fix.expectedLiftPts} pts)`,
        "",
        fix.rationale,
        "",
        "```diff",
        fix.diff,
        "```",
        "",
      );
    }
  }

  const slug = report.productName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "report";
  return new Response(`${lines.join("\n")}\n`, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `inline; filename="opusgen-report-${slug}-${report.id}.md"`,
    },
  });
}
