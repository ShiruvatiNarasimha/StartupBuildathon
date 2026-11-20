import { Type } from "@google/genai";
import type {
  DiagnosedCluster,
  GeneratedFix,
  LabTrialResult,
  PostboxPatchId,
  SurfaceProbeResult,
} from "@ledgerline/core";
import { createGeminiClient, DIAGNOSIS_FALLBACK_CHAIN, generateWithFallback } from "./client";

export type DiagnosisOutput = {
  executiveSummary: string;
  clusters: DiagnosedCluster[];
  fixes: GeneratedFix[];
};

const DIAGNOSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: {
      type: Type.STRING,
      description:
        "2-3 crisp sentences written like a senior engineer explaining findings to a founder. Concrete nouns, zero marketing hype.",
    },
    clusters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          pct: { type: Type.NUMBER },
          count: { type: Type.NUMBER },
          artifact: { type: Type.STRING },
          severity: { type: Type.STRING, enum: ["critical", "high", "medium"] },
          rootCause: { type: Type.STRING },
          recommendedFix: { type: Type.STRING },
        },
        required: ["id", "title", "pct", "count", "artifact", "severity", "rootCause", "recommendedFix"],
      },
    },
    fixes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          filePath: { type: Type.STRING },
          patchId: {
            type: Type.STRING,
            description:
              "For Postbox Live only: one of 'fix-214-403-scope', 'fix-215-quickstart-sdk', 'fix-216-mcp-schema' if applicable, else empty string.",
          },
          rationale: { type: Type.STRING },
          expectedLiftPts: { type: Type.NUMBER },
          beforeSnippet: { type: Type.STRING },
          afterSnippet: { type: Type.STRING },
          diff: { type: Type.STRING, description: "Unified diff starting with - and + lines." },
        },
        required: ["id", "title", "filePath", "rationale", "expectedLiftPts", "beforeSnippet", "afterSnippet", "diff"],
      },
    },
  },
  required: ["executiveSummary", "clusters", "fixes"],
};

const VALID_PATCH_IDS = new Set<string>(["fix-214-403-scope", "fix-215-quickstart-sdk", "fix-216-mcp-schema"]);

/**
 * Uses Gemini 2.5 Pro (with automatic fallback to Flash if rate-limited) to cluster real
 * lab failures, pinpoint root-cause artifacts, and synthesize concrete unified diffs.
 */
export async function diagnoseAndGenerateFixes(opts: {
  productName: string;
  targetKind: "external" | "postbox-live";
  probe: SurfaceProbeResult;
  trials: LabTrialResult[];
  activePatches: PostboxPatchId[];
}): Promise<DiagnosisOutput> {
  const ai = createGeminiClient();

  const compactTrials = opts.trials.map((t) => ({
    task: t.taskTitle,
    mode: t.mode,
    passed: t.passed,
    chosenVendor: t.chosenVendor,
    turns: t.turns,
    tokens: t.tokensUsed,
    errorCount: t.errorCount,
    failureReason: t.failureReason,
    failureCode: t.failureCode,
    offendingArtifact: t.offendingArtifact,
    summary: t.agentSummary,
    toolCalls: t.toolCalls.map((c) => ({
      tool: c.tool,
      status: c.status,
      isError: c.isError,
      preview: c.outputPreview.slice(0, 160),
    })),
  }));

  const prompt = [
    `You are Opusgen's Root-Cause Diagnosis Engine analyzing real AI agent evaluation traces for "${opts.productName}".`,
    `Target kind: ${opts.targetKind}. Active patches already applied: ${JSON.stringify(opts.activePatches)}.`,
    "Rules:",
    "- Never invent statistics not grounded in the probe and trial traces below.",
    "- Every fix must improve shared human+agent content (docs, llms.txt, error messages, MCP schemas). Never suggest cloaking.",
    "- If targetKind is 'postbox-live' and a failure matches one of the unpatched Postbox bugs, set patchId to the exact matching ID ('fix-214-403-scope', 'fix-215-quickstart-sdk', or 'fix-216-mcp-schema').",
    "- If all trials passed, return 0 critical clusters and focus the summary on verified stability and any minor surface improvements (like /llms.txt or Markdown negotiation).",
    "",
    "Surface Probe Result:",
    JSON.stringify(
      {
        targetUrl: opts.probe.targetUrl,
        hasLlmsTxt: opts.probe.hasLlmsTxt,
        hasLlmsFullTxt: opts.probe.hasLlmsFullTxt,
        supportsMarkdownNegotiation: opts.probe.supportsMarkdownNegotiation,
        hasOpenApiSpec: opts.probe.hasOpenApiSpec,
        htmlTokens: opts.probe.htmlTokens,
        markdownTokens: opts.probe.markdownTokens,
        tokenInflationRatio: opts.probe.tokenInflationRatio,
        deadEndCount: opts.probe.deadEndCount,
        checks: opts.probe.checks,
      },
      null,
      2,
    ),
    "",
    "Real Lab Trials:",
    JSON.stringify(compactTrials, null, 2),
  ].join("\n");

  const { response } = await generateWithFallback(ai, DIAGNOSIS_FALLBACK_CHAIN, {
    contents: prompt,
    config: {
      temperature: 0.15,
      responseMimeType: "application/json",
      responseSchema: DIAGNOSIS_SCHEMA,
    },
  });
  const raw = JSON.parse(response.text ?? "{}") as DiagnosisOutput;

  return {
    executiveSummary: raw.executiveSummary || "Audit complete.",
    clusters: Array.isArray(raw.clusters) ? raw.clusters : [],
    fixes: (Array.isArray(raw.fixes) ? raw.fixes : []).map((fix) => ({
      ...fix,
      patchId: fix.patchId && VALID_PATCH_IDS.has(fix.patchId) ? (fix.patchId as PostboxPatchId) : undefined,
    })),
  };
}
