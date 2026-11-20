import { Type } from "@google/genai";
import type { AgentEvent } from "@ledgerline/core";
import { CLASSIFIER_FALLBACK_CHAIN, createGeminiClient, generateWithFallback } from "./client";

export type ClassifiedJourney = {
  accountId: string;
  agentFamily: string;
  intent: string;
  outcome: "succeeded" | "abandoned" | "stuck" | "in_progress";
  blockerCluster: string | null;
  recommendedAction: string;
  eventCount: number;
  errorCount: number;
  modelUsed: string;
  classifiedAt: string;
};

const JOURNEY_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    intent: {
      type: Type.STRING,
      description: "Short plain-English developer intent inferred from the requests, e.g. 'Send password-reset email'.",
    },
    outcome: {
      type: Type.STRING,
      enum: ["succeeded", "abandoned", "stuck", "in_progress"],
    },
    blockerCluster: {
      type: Type.STRING,
      description: "Exact failure cluster name if blocked/abandoned (e.g. '403 on first send', 'MCP schema mismatch'), else empty string.",
    },
    recommendedAction: {
      type: Type.STRING,
      description: "One concrete engineering/docs fix to unblock this agent.",
    },
  },
  required: ["intent", "outcome", "blockerCluster", "recommendedAction"],
};

/**
 * Uses Gemma 4 / Gemini Flash-Lite (structured output) to classify a stitched account journey's
 * intent, outcome, and failure cluster from raw production telemetry events.
 */
export async function classifyStitchedJourney(
  accountId: string,
  events: readonly AgentEvent[],
): Promise<ClassifiedJourney> {
  const ordered = [...events].sort((a, b) => a.ts.localeCompare(b.ts));
  const agentFamily = ordered[0]?.agentFamily ?? "unknown";
  const errorCount = ordered.filter((e) => /^[45]\d\d$/.test(e.statusCode) || e.statusCode === "error").length;

  const timeline = ordered.slice(-20).map((e) => ({
    ts: e.ts.slice(11, 19),
    surface: e.surface,
    endpoint: e.endpointOrTool,
    status: e.statusCode,
    errorCode: e.errorCode,
  }));

  const prompt = [
    `Classify this AI agent's product journey for account ${accountId} (agent: ${agentFamily}).`,
    "Return JSON only matching the schema.",
    `Timeline: ${JSON.stringify(timeline)}`,
  ].join("\n");

  const ai = createGeminiClient();
  const { response, modelUsed } = await generateWithFallback(ai, CLASSIFIER_FALLBACK_CHAIN, {
    contents: prompt,
    config: {
      temperature: 0.1,
      responseMimeType: "application/json",
      responseSchema: JOURNEY_SCHEMA,
    },
  });

  const parsed = JSON.parse(response.text ?? "{}") as {
    intent?: string;
    outcome?: ClassifiedJourney["outcome"];
    blockerCluster?: string;
    recommendedAction?: string;
  };

  return {
    accountId,
    agentFamily,
    intent: parsed.intent || "Integrate API",
    outcome: parsed.outcome || (errorCount > 0 ? "stuck" : "succeeded"),
    blockerCluster: parsed.blockerCluster?.trim() ? parsed.blockerCluster.trim() : null,
    recommendedAction: parsed.recommendedAction || "Inspect failing endpoint response body.",
    eventCount: ordered.length,
    errorCount,
    modelUsed,
    classifiedAt: new Date().toISOString(),
  };
}
