"use client";

import { BrandMark } from "@ledgerline/ui/brand-mark";
import { Button } from "@ledgerline/ui/button";
import { CopyButton } from "@ledgerline/ui/copy-button";
import { cn } from "@ledgerline/ui/lib/cn";
import type {
  AgentReportRecord,
  ConfidenceInterval,
  PostboxPatchId,
  PostboxPatchState,
} from "@ledgerline/core";
import { ArrowLeft, Check, ChevronDown, ChevronRight, Download, FileCode2, FlaskConical, Loader2, Printer, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type ReportResponse = {
  report: AgentReportRecord;
  baseline: {
    id: string;
    efficacy: ConfidenceInterval | null;
    activePatches: PostboxPatchId[];
    createdAt: string;
  } | null;
  lift: { liftPts: number; zScore: number; significant: boolean } | null;
  patches: PostboxPatchState[];
};

const RUNNING_STATUSES = new Set(["queued", "probing", "running_lab", "diagnosing"]);

export function ReportDetailView({ initial }: { initial: ReportResponse }) {
  const router = useRouter();
  const [data, setData] = useState<ReportResponse>(initial);
  const [logs, setLogs] = useState<string[]>([]);
  const [expandedTrial, setExpandedTrial] = useState<string | null>(null);
  const [applyingPatch, setApplyingPatch] = useState<string | null>(null);

  const { report, baseline, lift, patches } = data;
  const isRunning = RUNNING_STATUSES.has(report.status);

  useEffect(() => {
    if (!isRunning) return;

    const es = new EventSource(`/api/v1/stream?reportId=${encodeURIComponent(report.id)}`);
    es.addEventListener("report_progress", (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as { message?: string };
        if (parsed.message) {
          setLogs((prev) => [...prev.slice(-14), parsed.message!]);
        }
      } catch {
        // ignore
      }
    });

    const poll = setInterval(async () => {
      try {
        const res = await fetch(`/api/v1/reports/${report.id}`, { cache: "no-store" });
        if (res.ok) {
          const next = (await res.json()) as ReportResponse;
          setData(next);
          if (!RUNNING_STATUSES.has(next.report.status)) {
            clearInterval(poll);
            es.close();
          }
        }
      } catch {
        // retry on next tick
      }
    }, 1500);

    return () => {
      clearInterval(poll);
      es.close();
    };
  }, [isRunning, report.id]);

  async function applyPatchAndReverify(patchId: PostboxPatchId) {
    setApplyingPatch(patchId);
    try {
      await fetch("/api/v1/sandbox/postbox/patches", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patchId, enabled: true }),
      });
      const res = await fetch("/api/v1/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetKind: "postbox-live",
          category: report.category,
          baselineReportId: report.id,
        }),
      });
      if (res.ok) {
        const next = (await res.json()) as { report: AgentReportRecord };
        router.push(`/reports/${next.report.id}`);
      }
    } finally {
      setApplyingPatch(null);
    }
  }

  async function applyAllPatchesAndReverify() {
    setApplyingPatch("all");
    try {
      for (const p of patches) {
        if (!p.enabled) {
          await fetch("/api/v1/sandbox/postbox/patches", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ patchId: p.patchId, enabled: true }),
          });
        }
      }
      const res = await fetch("/api/v1/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetKind: "postbox-live",
          category: report.category,
          baselineReportId: report.id,
        }),
      });
      if (res.ok) {
        const next = (await res.json()) as { report: AgentReportRecord };
        router.push(`/reports/${next.report.id}`);
      }
    } finally {
      setApplyingPatch(null);
    }
  }

  return (
    <div data-surface="paper" className="min-h-dvh bg-surface text-fg-body">
      <header className="sticky top-0 z-30 border-b border-hairline bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-page items-center justify-between gap-4 px-5 md:px-8 lg:px-10">
          <div className="flex items-center gap-4">
            <Link href="/report" className="type-label inline-flex items-center gap-1.5 text-fg-secondary hover:text-fg">
              <ArrowLeft className="size-3.5" /> Live Agent Lab
            </Link>
            <span className="h-4 w-px bg-hairline" />
            <Link href="/" className="flex items-center gap-2 text-fg">
              <BrandMark />
              <span className="font-display text-base font-semibold">Opusgen</span>
            </Link>
          </div>
          <span className="type-label text-fg-muted">Report {report.id}</span>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-page px-5 py-10 md:px-8 lg:px-10">
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="type-label text-fg-muted">
              Agent Experience Report · {report.category} · {report.modelsUsed.join(" + ")}
            </p>
            <h1 className="type-h2 mt-2 text-fg">{report.productName}</h1>
            <p className="type-data mt-1 text-fg-muted">{report.targetUrl}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {report.status === "completed" ? (
              <>
                <a
                  href={`/api/v1/reports/${report.id}/markdown`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="type-label inline-flex items-center gap-1.5 rounded-control border border-hairline bg-raised px-2.5 py-1.5 text-fg hover:border-fg"
                >
                  <Download className="size-3.5" /> Markdown
                </a>
                <a
                  href={`/api/v1/reports/${report.id}/skill`}
                  className="type-label inline-flex items-center gap-1.5 rounded-control border border-hairline bg-raised px-2.5 py-1.5 text-fg hover:border-fg"
                >
                  <FileCode2 className="size-3.5" /> Export SKILL.md
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="type-label inline-flex items-center gap-1.5 rounded-control border border-hairline bg-raised px-2.5 py-1.5 text-fg hover:border-fg"
                >
                  <Printer className="size-3.5" /> Print / PDF
                </button>
              </>
            ) : null}
            <span
              className={cn(
                "type-label inline-flex items-center gap-1.5 rounded-control border px-3 py-1.5",
                report.status === "failed"
                  ? "border-mark text-accent"
                  : report.status === "completed"
                    ? "border-hairline bg-raised text-fg"
                    : "border-fg bg-ink text-paper",
              )}
            >
              {isRunning ? <Loader2 className="size-3.5 animate-spin" /> : null}
              {report.status.replace("_", " ")}
            </span>
          </div>
        </div>

        {/* Live Progress Console while running */}
        {isRunning ? (
          <section data-surface="ink" className="mt-6 rounded-panel border border-hairline bg-surface p-5 text-fg">
            <div className="flex items-center gap-2.5">
              <Loader2 className="size-4 animate-spin text-accent" />
              <p className="font-mono text-sm">Executing real Google AI Agent Lab trials...</p>
            </div>
            <div className="mt-3 space-y-1 font-mono text-xs text-fg-secondary">
              {logs.length === 0 ? (
                <p>Waiting for first probe &amp; Gemini tool-call response...</p>
              ) : (
                logs.map((line, i) => (
                  <p key={`${i}-${line}`} className="truncate">
                    &gt; {line}
                  </p>
                ))
              )}
            </div>
          </section>
        ) : null}

        {report.status === "failed" && report.errorMessage ? (
          <div role="alert" className="mt-6 flex items-start gap-3 rounded-card border border-mark bg-raised p-4 text-accent">
            <ShieldAlert className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-medium text-fg">Audit failed</p>
              <p className="mt-1 font-mono text-xs">{report.errorMessage}</p>
            </div>
          </div>
        ) : null}

        {/* Verified Before -> After Lift Banner */}
        {baseline && lift && report.efficacy && baseline.efficacy ? (
          <section className="mt-6 rounded-panel border border-fg bg-raised p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="type-label text-fg-muted">
                  Lab verification against baseline{" "}
                  <Link href={`/reports/${baseline.id}`} className="underline">
                    {baseline.id}
                  </Link>
                </p>
                <p className="type-h3 mt-1 text-fg">
                  Efficacy moved from {baseline.efficacy.rate}% to {report.efficacy.rate}% (
                  {lift.liftPts >= 0 ? `+${lift.liftPts}` : lift.liftPts} pts)
                </p>
              </div>
              <span
                className={cn(
                  "type-label rounded-control border px-3 py-1.5",
                  lift.significant ? "border-fg bg-ink text-paper" : "border-hairline text-fg-secondary",
                )}
              >
                {lift.significant ? `Statistically significant (z=${lift.zScore})` : `z=${lift.zScore}`}
              </span>
            </div>

            <div className="mt-5 space-y-3 border-t border-hairline pt-4">
              <div className="grid grid-cols-12 items-center gap-3">
                <span className="type-label col-span-3 text-fg-muted">Before (main)</span>
                <div className="col-span-7 h-2.5 overflow-hidden rounded-full bg-sunken">
                  <div className="h-full bg-mark" style={{ width: `${Math.max(2, baseline.efficacy.rate)}%` }} />
                </div>
                <span className="type-data col-span-2 text-right text-accent">{baseline.efficacy.rate}%</span>
              </div>
              <div className="grid grid-cols-12 items-center gap-3">
                <span className="type-label col-span-3 text-fg">After (patched)</span>
                <div className="col-span-7 h-2.5 overflow-hidden rounded-full bg-sunken">
                  <div className="h-full bg-ink" style={{ width: `${Math.max(2, report.efficacy.rate)}%` }} />
                </div>
                <span className="type-data col-span-2 text-right font-medium text-fg">{report.efficacy.rate}%</span>
              </div>
            </div>
          </section>
        ) : report.targetKind === "postbox-live" &&
          report.status === "completed" &&
          patches.some((p) => !p.enabled) ? (
          <section className="mt-6 flex flex-col gap-3 rounded-panel border border-hairline-strong bg-raised p-5 sm:flex-row sm:items-center sm:justify-between print:hidden">
            <div>
              <p className="type-label text-fg-muted">Closed-loop verification ready</p>
              <p className="text-sm font-medium text-fg">
                Apply all diagnosed Postbox Live fixes and rerun real Gemini agents to prove the lift live.
              </p>
            </div>
            <Button size="sm" disabled={applyingPatch !== null} onClick={applyAllPatchesAndReverify}>
              <FlaskConical className="size-3.5" />
              {applyingPatch === "all" ? "Patching & rerunning lab..." : "Apply all fixes & verify lift"}
            </Button>
          </section>
        ) : null}

        {/* Executive Summary */}
        {report.executiveSummary ? (
          <section className="mt-6 rounded-panel border border-hairline bg-raised p-6">
            <p className="type-label text-fg-muted">Diagnosis summary ({report.modelsUsed[1] ?? "Gemini"})</p>
            <p className="type-body-l mt-2 text-fg">{report.executiveSummary}</p>
          </section>
        ) : null}

        {/* 4 Key Metrics */}
        {report.efficacy ? (
          <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-card border border-hairline bg-raised p-5">
              <p className="type-label text-fg-muted">Success rate (efficacy)</p>
              <p className={cn("type-number mt-2", report.efficacy.rate < 60 ? "text-accent" : "text-fg")}>
                {report.efficacy.rate}%
              </p>
              <p className="type-label mt-2 text-fg-secondary">
                95% CI: {report.efficacy.low}%–{report.efficacy.high}% ({report.efficacy.successes}/{report.efficacy.trials} passed)
              </p>
            </div>

            <div className="rounded-card border border-hairline bg-raised p-5">
              <p className="type-label text-fg-muted">
                {report.propensity ? "Pick rate (propensity)" : "Active target patches"}
              </p>
              <p className="type-number mt-2 text-fg">
                {report.propensity ? `${report.propensity.rate}%` : `${report.activePatches.length}/3`}
              </p>
              <p className="type-label mt-2 text-fg-secondary">
                {report.propensity
                  ? `95% CI: ${report.propensity.low}%–${report.propensity.high}% (${report.propensity.successes}/${report.propensity.trials})`
                  : report.activePatches.length > 0
                    ? report.activePatches.join(", ")
                    : "Unpatched baseline"}
              </p>
            </div>

            <div className="rounded-card border border-hairline bg-raised p-5">
              <p className="type-label text-fg-muted">Median turns · tokens</p>
              <p className="type-number mt-2 text-fg">{report.medianTurns ?? "—"}</p>
              <p className="type-label mt-2 text-fg-secondary">
                {report.medianTokens ? `${report.medianTokens.toLocaleString()} tokens` : "—"} ·{" "}
                {report.medianDurationMs ? `${(report.medianDurationMs / 1000).toFixed(1)}s` : "—"}
              </p>
            </div>

            <div className="rounded-card border border-hairline bg-raised p-5">
              <p className="type-label text-fg-muted">Wasted errors / task</p>
              <p className={cn("type-number mt-2", (report.wastedRequestsPerTask ?? 0) > 0.5 ? "text-accent" : "text-fg")}>
                {report.wastedRequestsPerTask ?? 0}
              </p>
              <p className="type-label mt-2 text-fg-secondary">
                {report.probe?.tokenInflationRatio
                  ? `${report.probe.tokenInflationRatio}× HTML token bloat`
                  : `${report.probe?.deadEndCount ?? 0} probe dead-ends`}
              </p>
            </div>
          </section>
        ) : null}

        {/* Propensity Vendor Breakdown */}
        {report.propensityBreakdown.length > 0 ? (
          <section className="mt-8 rounded-panel border border-hairline bg-raised p-6">
            <p className="type-label text-fg-muted">Unbranded category tasks · wired vendor share</p>
            <div className="mt-4 space-y-3">
              {report.propensityBreakdown.map((row) => (
                <div key={row.vendor} className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-4 font-mono text-sm text-fg">
                    {row.vendor} {row.isTarget ? <span className="text-accent">(target)</span> : null}
                  </div>
                  <div className="col-span-6 h-2.5 overflow-hidden rounded-full bg-sunken">
                    <div
                      className={cn("h-full", row.isTarget ? "bg-ink" : "bg-data-grey")}
                      style={{ width: `${Math.max(4, row.sharePct)}%` }}
                    />
                  </div>
                  <div className="type-data col-span-2 text-right text-fg">
                    {row.sharePct}% ({row.picks})
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Surface Probe Checks */}
        {report.probe ? (
          <section className="mt-8 rounded-panel border border-hairline bg-raised">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3.5">
              <h2 className="font-display text-base font-semibold text-fg">Surface &amp; discoverability probe</h2>
              <span className="type-label text-fg-muted">
                /llms.txt: {report.probe.hasLlmsTxt ? "yes" : "no"} · Markdown negotiation:{" "}
                {report.probe.supportsMarkdownNegotiation ? "yes" : "no"}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-hairline text-fg-muted">
                    <th className="type-label px-4 py-2.5">Check</th>
                    <th className="type-label px-4 py-2.5">Status</th>
                    <th className="type-label px-4 py-2.5">Est. tokens</th>
                    <th className="type-label px-4 py-2.5">Latency</th>
                    <th className="type-label px-4 py-2.5">Finding</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {report.probe.checks.map((c) => (
                    <tr key={c.label} className="type-data">
                      <td className="px-4 py-2.5 text-fg">{c.label}</td>
                      <td className={cn("px-4 py-2.5 font-medium", c.ok ? "text-fg" : "text-accent")}>
                        {c.status ?? "ERR"}
                      </td>
                      <td className="px-4 py-2.5 text-fg-secondary">{c.estimatedTokens.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-fg-muted">{c.latencyMs} ms</td>
                      <td className="px-4 py-2.5 font-sans text-xs text-fg-secondary">{c.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {/* Diagnosed Failure Clusters */}
        {report.clusters.length > 0 ? (
          <section className="mt-8">
            <h2 className="type-h3 text-fg">Diagnosed failure clusters</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {report.clusters.map((cluster) => (
                <div key={cluster.id} className="rounded-card border border-hairline bg-raised p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-fg">{cluster.title}</h3>
                    <span
                      className={cn(
                        "type-label shrink-0 rounded-control border px-2 py-0.5",
                        cluster.severity === "critical" ? "border-mark text-accent" : "border-hairline text-fg-secondary",
                      )}
                    >
                      {cluster.severity} · {cluster.pct}%
                    </span>
                  </div>
                  <p className="type-label mt-1.5 text-fg-muted">Artifact: {cluster.artifact}</p>
                  <p className="type-body mt-3 text-sm text-fg-secondary">{cluster.rootCause}</p>
                  <p className="mt-3 border-t border-hairline pt-2.5 text-xs text-fg">
                    <strong>Fix:</strong> {cluster.recommendedFix}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Generated Fixes & Unified Diffs */}
        {report.fixes.length > 0 ? (
          <section className="mt-8">
            <h2 className="type-h3 text-fg">Generated fixes (ready to ship)</h2>
            <div className="mt-4 space-y-5">
              {report.fixes.map((fix) => {
                const livePatch = fix.patchId ? patches.find((p) => p.patchId === fix.patchId) : null;
                return (
                  <div key={fix.id} className="overflow-hidden rounded-panel border border-hairline bg-raised">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-4">
                      <div>
                        <p className="font-mono text-xs text-fg-muted">{fix.filePath}</p>
                        <h3 className="mt-0.5 font-display text-lg font-semibold text-fg">{fix.title}</h3>
                        <p className="mt-1 text-sm text-fg-secondary">{fix.rationale}</p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="type-label rounded-control border border-hairline px-2.5 py-1 text-fg">
                          Est. +{fix.expectedLiftPts} pts
                        </span>
                        <CopyButton text={fix.diff} label="Copy diff" copiedLabel="Copied" />
                        {livePatch ? (
                          <Button
                            size="sm"
                            disabled={applyingPatch !== null}
                            onClick={() => applyPatchAndReverify(livePatch.patchId)}
                          >
                            {livePatch.enabled ? <Check className="size-3.5" /> : <FlaskConical className="size-3.5" />}
                            {applyingPatch === livePatch.patchId
                              ? "Applying & rerunning..."
                              : livePatch.enabled
                                ? "Re-verify lab"
                                : "Apply patch & re-verify live"}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                    <pre
                      data-surface="ink"
                      className="overflow-x-auto bg-surface p-4 font-mono text-xs leading-relaxed text-fg"
                    >
                      {fix.diff.split("\n").map((line, idx) => (
                        <div
                          key={idx}
                          className={cn(
                            line.startsWith("-") ? "text-accent" : line.startsWith("+") ? "text-paper" : "text-fg-secondary",
                          )}
                        >
                          {line}
                        </div>
                      ))}
                    </pre>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Individual Real Agent Trials + Expandable Tool Calls */}
        {report.trials.length > 0 ? (
          <section className="mt-10">
            <h2 className="type-h3 text-fg">Real Gemini agent trial transcripts</h2>
            <p className="type-body mt-1 text-sm text-fg-secondary">
              Every tool call, HTTP status code, and token count below was executed live in this run.
            </p>
            <div className="mt-4 divide-y divide-hairline overflow-hidden rounded-panel border border-hairline bg-raised">
              {report.trials.map((trial) => {
                const open = expandedTrial === trial.trialId;
                return (
                  <div key={trial.trialId}>
                    <button
                      type="button"
                      onClick={() => setExpandedTrial(open ? null : trial.trialId)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-surface/60"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {open ? (
                          <ChevronDown className="size-4 shrink-0 text-fg-muted" />
                        ) : (
                          <ChevronRight className="size-4 shrink-0 text-fg-muted" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-fg">
                            {trial.taskTitle}{" "}
                            <span className="font-mono text-xs text-fg-muted">· trial {trial.trialIndex}</span>
                          </p>
                          <p className="truncate text-xs text-fg-secondary">
                            {trial.failureReason ?? trial.agentSummary}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-4">
                        <span className="type-data hidden text-fg-muted sm:inline">
                          {trial.turns} turns · {trial.tokensUsed.toLocaleString()} tok · {(trial.durationMs / 1000).toFixed(1)}s
                        </span>
                        <span
                          className={cn(
                            "type-label rounded-control border px-2 py-0.5 font-medium",
                            trial.passed ? "border-fg bg-ink text-paper" : "border-mark text-accent",
                          )}
                        >
                          {trial.passed ? "PASS" : "FAIL"}
                        </span>
                      </div>
                    </button>

                    {open ? (
                      <div className="border-t border-hairline bg-surface px-5 py-4">
                        <p className="text-xs text-fg-secondary">{trial.agentSummary}</p>
                        <ol className="mt-3 space-y-2">
                          {trial.toolCalls.map((call) => (
                            <li
                              key={call.step}
                              className="rounded-control border border-hairline bg-raised px-3.5 py-2.5 font-mono text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-fg">
                                  #{call.step} {call.tool}({JSON.stringify(call.args)})
                                </span>
                                <span className={cn("font-medium", call.isError ? "text-accent" : "text-fg")}>
                                  {call.status} · {call.latencyMs}ms
                                </span>
                              </div>
                              <p className="mt-1.5 break-all text-fg-muted">{call.outputPreview}</p>
                            </li>
                          ))}
                        </ol>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
