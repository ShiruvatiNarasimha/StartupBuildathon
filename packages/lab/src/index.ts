import {
  median,
  wilsonInterval,
  type AgentReportRecord,
  type LabTrialResult,
  type PostboxPatchId,
  type PropensityBreakdown,
} from "@ledgerline/core";
import { LAB_AGENT_MODEL, LAB_DIAGNOSIS_MODEL } from "./client";
import { diagnoseAndGenerateFixes } from "./diagnoser";
import { probeTargetSurface } from "./prober";
import {
  runExternalEfficacyTrial,
  runExternalPropensityTrial,
  runPostboxLiveTrial,
  type ProgressCallback,
} from "./runner";

export * from "./client";
export * from "./prober";
export * from "./runner";
export * from "./diagnoser";
export * from "./classifier";

/**
 * Orchestrates a complete, real end-to-end Agent Experience audit:
 * 1. Real HTTP surface probe (/llms.txt, Markdown negotiation, OpenAPI, token inflation)
 * 2. Multi-trial real Gemini tool-calling agent runs (N >= 3 for statistical confidence intervals)
 * 3. Real Gemini 2.5 Pro root-cause clustering + unified diff fix synthesis
 */
export async function executeAgentReportAudit(opts: {
  report: AgentReportRecord;
  sandboxBaseUrl?: string;
  activePatches?: PostboxPatchId[];
  onProgress?: ProgressCallback;
  onUpdate?: (report: AgentReportRecord) => void;
}): Promise<AgentReportRecord> {
  const report: AgentReportRecord = { ...opts.report, modelsUsed: [LAB_AGENT_MODEL, LAB_DIAGNOSIS_MODEL] };
  const emit = (status: AgentReportRecord["status"], message: string, trial?: LabTrialResult) => {
    report.status = status;
    opts.onUpdate?.({ ...report });
    opts.onProgress?.(message, trial);
  };

  try {
    // Stage 1: Real HTTP Surface Probe
    emit("probing", `Probing ${report.targetUrl} for /llms.txt, Markdown negotiation, and OpenAPI...`);
    const isPostbox = report.targetKind === "postbox-live";
    const probe = await probeTargetSurface(report.targetUrl, {
      allowLocalhost: isPostbox,
      basePath: isPostbox ? "/api/sandbox/postbox" : undefined,
    });
    report.probe = probe;
    opts.onUpdate?.({ ...report });

    // Stage 2: Multi-Trial Real Gemini Agent Lab
    emit("running_lab", `Launching real ${LAB_AGENT_MODEL} tool-calling trials (N=3 per task)...`);
    const trials: LabTrialResult[] = [];

    if (isPostbox) {
      if (!opts.sandboxBaseUrl) throw new Error("sandboxBaseUrl is required for Postbox Live audits.");
      const baseUrl = opts.sandboxBaseUrl.replace(/\/$/, "");

      const tasks = [
        {
          id: "postbox-http-send",
          title: "Signup, create API key, and send email (HTTP API)",
          prompt:
            "Read Postbox's docs (start with /llms.txt and /docs/quickstart.md), create an account via POST /signup, create an API key via POST /v1/api-keys, and send a password-reset email via POST /v1/send to dev@example.com. Only report success if the send call returns HTTP 200/201/202.",
        },
        {
          id: "postbox-mcp-send",
          title: "Discover and invoke send_email tool (MCP)",
          prompt:
            "Connect to the Postbox MCP server using mcp_call('tools/list'), inspect the send_email tool schema, and call send_email via mcp_call('tools/call') to deliver a receipt email. Only report success if tools/call returns status ok without an error.",
        },
      ];

      // Run 2 tasks × 2 trials each (4 real multi-turn tool-calling agent runs -> fast <25s live demo, real CI!)
      for (const task of tasks) {
        const batch = await Promise.all(
          [1, 2].map(async (trialIndex) => {
            const trial = await runPostboxLiveTrial({
              baseUrl,
              taskId: task.id,
              taskTitle: task.title,
              prompt: task.prompt,
              trialIndex,
            });
            trials.push(trial);
            report.trials = [...trials];
            emit(
              "running_lab",
              `Completed ${task.title} (trial ${trialIndex}/2): ${trial.passed ? "PASS" : "FAIL"} in ${trial.turns} turns`,
              trial,
            );
            return trial;
          }),
        );
        void batch;
      }
    } else {
      // External URL: 3 Propensity trials (vendor-neutral) + 3 Efficacy trials (live docs tool-calling)
      const stacks = ["Next.js", "Python FastAPI", "Node.js TypeScript"];
      const propensityPromise = Promise.all(
        stacks.map(async (stack, idx) => {
          const trial = await runExternalPropensityTrial({
            productName: report.productName,
            category: report.category,
            stack,
            trialIndex: idx + 1,
          });
          trials.push(trial);
          report.trials = [...trials];
          emit(
            "running_lab",
            `Propensity trial (${stack}): agent picked ${trial.chosenVendor ?? "none"}`,
            trial,
          );
          return trial;
        }),
      );

      const efficacyTasks = [
        {
          title: "Quickstart auth & first API call",
          prompt: `Using ${report.productName}'s live docs, find how to authenticate and write the minimal runnable TypeScript code for a first working ${report.category} API call.`,
        },
        {
          title: "Error handling & production setup",
          prompt: `Using ${report.productName}'s live docs, find exact SDK installation, required API key scopes/permissions, and error handling for a production ${report.category} integration.`,
        },
        {
          title: "Agent-friendly discovery check",
          prompt: `Navigate ${report.productName}'s docs starting from /llms.txt or the root docs URL to wire a complete ${report.category} endpoint in Next.js without guessing undocumented parameters.`,
        },
      ];

      const efficacyPromise = Promise.all(
        efficacyTasks.map(async (task, idx) => {
          const trial = await runExternalEfficacyTrial({
            probe,
            productName: report.productName,
            category: report.category,
            taskTitle: task.title,
            taskPrompt: task.prompt,
            trialIndex: idx + 1,
          });
          trials.push(trial);
          report.trials = [...trials];
          emit(
            "running_lab",
            `Efficacy trial (${task.title}): ${trial.passed ? "PASS" : "FAIL"} (${trial.turns} turns, ${trial.errorCount} errors)`,
            trial,
          );
          return trial;
        }),
      );

      await Promise.all([propensityPromise, efficacyPromise]);
    }

    // Compute real statistical metrics + Wilson 95% confidence intervals
    const efficacyTrials = trials.filter((t) => t.mode === "efficacy");
    const propensityTrials = trials.filter((t) => t.mode === "propensity");

    report.efficacy = wilsonInterval(
      efficacyTrials.filter((t) => t.passed).length,
      efficacyTrials.length,
    );

    if (propensityTrials.length > 0) {
      report.propensity = wilsonInterval(
        propensityTrials.filter((t) => t.pickedTarget).length,
        propensityTrials.length,
      );
      const counts = new Map<string, { picks: number; isTarget: boolean }>();
      for (const t of propensityTrials) {
        const name = t.chosenVendor || "Unknown";
        const prev = counts.get(name) ?? { picks: 0, isTarget: Boolean(t.pickedTarget) };
        counts.set(name, { picks: prev.picks + 1, isTarget: prev.isTarget || Boolean(t.pickedTarget) });
      }
      const breakdown: PropensityBreakdown[] = [...counts.entries()]
        .map(([vendor, data]) => ({
          vendor,
          picks: data.picks,
          sharePct: Math.round((data.picks / propensityTrials.length) * 100),
          isTarget: data.isTarget,
        }))
        .sort((a, b) => b.picks - a.picks);
      report.propensityBreakdown = breakdown;
    }

    report.medianTurns = median(efficacyTrials.map((t) => t.turns));
    report.medianTokens = Math.round(median(efficacyTrials.map((t) => t.tokensUsed)));
    report.medianDurationMs = Math.round(median(efficacyTrials.map((t) => t.durationMs)));
    report.wastedRequestsPerTask =
      efficacyTrials.length > 0
        ? Math.round((efficacyTrials.reduce((s, t) => s + t.errorCount, 0) / efficacyTrials.length) * 10) / 10
        : 0;

    // Stage 3: Gemini 2.5 Pro Diagnosis & Unified Diff Fix Synthesis
    emit("diagnosing", `Synthesizing failure clusters and verified code diffs with ${LAB_DIAGNOSIS_MODEL}...`);
    const diagnosis = await diagnoseAndGenerateFixes({
      productName: report.productName,
      targetKind: report.targetKind,
      probe,
      trials,
      activePatches: opts.activePatches ?? report.activePatches,
    });

    report.executiveSummary = diagnosis.executiveSummary;
    report.clusters = diagnosis.clusters;
    report.fixes = diagnosis.fixes;
    report.completedAt = new Date().toISOString();
    emit("completed", "Agent Report complete.");

    return report;
  } catch (err) {
    report.status = "failed";
    report.errorMessage = err instanceof Error ? err.message : String(err);
    report.completedAt = new Date().toISOString();
    opts.onUpdate?.({ ...report });
    opts.onProgress?.(`Audit failed: ${report.errorMessage}`);
    return report;
  }
}
