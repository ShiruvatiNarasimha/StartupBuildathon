import { GoogleGenAI, type GenerateContentParameters, type GenerateContentResponse } from "@google/genai";

export const LAB_AGENT_MODEL = process.env.GEMINI_LAB_MODEL || "gemini-3-flash-preview";
export const LAB_DIAGNOSIS_MODEL = process.env.GEMINI_DIAGNOSIS_MODEL || "gemini-3-flash-preview";
export const LAB_CLASSIFIER_MODEL = process.env.GEMINI_CLASSIFIER_MODEL || "gemini-flash-lite-latest";

export const AGENT_FALLBACK_CHAIN = [
  LAB_AGENT_MODEL,
  "gemini-3-flash-preview",
  "gemini-flash-lite-latest",
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
].filter((v, i, arr) => arr.indexOf(v) === i);

export const DIAGNOSIS_FALLBACK_CHAIN = [
  LAB_DIAGNOSIS_MODEL,
  "gemini-3-flash-preview",
  "gemini-flash-lite-latest",
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-flash-latest",
].filter((v, i, arr) => arr.indexOf(v) === i);

export const CLASSIFIER_FALLBACK_CHAIN = [
  LAB_CLASSIFIER_MODEL,
  "gemini-flash-lite-latest",
  "gemini-3-flash-preview",
  "gemma-4-31b-it",
  "gemini-3.5-flash-lite",
].filter((v, i, arr) => arr.indexOf(v) === i);

export function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  return key.trim() ? key.trim() : null;
}

export function isGeminiConfigured(): boolean {
  return getGeminiApiKey() !== null;
}

export function isVertexExpressKey(): boolean {
  return process.env.GOOGLE_GENAI_USE_VERTEXAI === "true";
}

export function createGeminiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY=your_key to apps/web/.env.local (get a key at https://aistudio.google.com/apikey).",
    );
  }
  if (isVertexExpressKey()) {
    return new GoogleGenAI({ vertexai: true, apiKey });
  }
  return new GoogleGenAI({ apiKey });
}

function isRetryableOrUnavailable(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /503|429|404|UNAVAILABLE|RESOURCE_EXHAUSTED|NOT_FOUND|overloaded|high demand|timed out/i.test(msg);
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

/**
 * Production-resilient Gemini call with per-call timeout, bounded backoff, and ordered model fallback,
 * ensuring live demos and nightly lab runs never hang or crash on transient 503 demand spikes.
 */
export async function generateWithFallback(
  ai: GoogleGenAI,
  models: readonly string[],
  params: Omit<GenerateContentParameters, "model">,
): Promise<{ response: GenerateContentResponse; modelUsed: string }> {
  let lastError: unknown;
  for (let i = 0; i < models.length; i++) {
    const model = models[i]!;
    try {
      const response = await withTimeout(
        ai.models.generateContent({ ...params, model }),
        22_000,
        model,
      );
      return { response, modelUsed: model };
    } catch (err) {
      lastError = err;
      if (!isRetryableOrUnavailable(err)) throw err;
      await new Promise((r) => setTimeout(r, 300 + i * 200));
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}
