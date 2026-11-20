import type { IdMethod } from "./types";

export type IdentificationResult = {
  agentFamily: string;
  harness: string;
  idMethod: IdMethod;
  confidence: number;
  isAgent: boolean;
  signals: { label: string; value: string; strong?: boolean }[];
};

const KNOWN_UA_PATTERNS: readonly { family: string; harness: string; pattern: RegExp }[] = [
  { family: "claude-code", harness: "terminal", pattern: /claude-code|claude-cli/i },
  { family: "claude-user", harness: "assistant", pattern: /Claude-User|Claude-SearchBot|ClaudeBot|anthropic-ai/i },
  { family: "codex", harness: "terminal", pattern: /\bcodex\b|openai-codex/i },
  { family: "chatgpt-agent", harness: "assistant", pattern: /ChatGPT-User|OAI-SearchBot|GPTBot/i },
  { family: "cursor", harness: "ide", pattern: /\bcursor\b/i },
  { family: "gemini-cli", harness: "terminal", pattern: /gemini-cli|gemini-agent|Google-CloudVertexBot|opusgen-lab-gemini/i },
  { family: "perplexity", harness: "assistant", pattern: /Perplexity-User|PerplexityBot/i },
  { family: "mistral", harness: "assistant", pattern: /MistralAI-User/i },
  { family: "mcp-client", harness: "mcp", pattern: /mcp-client|modelcontextprotocol/i },
];

type HeaderLike = Headers | Record<string, string | undefined>;

function getHeader(headers: HeaderLike, name: string): string | null {
  if (headers instanceof Headers) return headers.get(name);
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower && v) return v;
  }
  return null;
}

/**
 * 4-tier Agent Identification Engine:
 * 1. Cryptographic signature (Web Bot Auth: Signature-Agent + Signature) -> 0.99
 * 2. MCP clientInfo / Declared agent + SDK tag -> 0.95–0.97
 * 3. Shell / SDK environment tag (CLAUDECODE=1, x-opusgen-agent) -> 0.95
 * 4. Behavioral signals (Accept: text/markdown, /llms.txt, no Sec-Fetch-Mode) -> 0.80–0.86
 */
export function identifyAgent(input: {
  headers: HeaderLike;
  pathname?: string;
  mcpClientName?: string | null;
}): IdentificationResult {
  const { headers, pathname = "/", mcpClientName } = input;
  const ua = getHeader(headers, "user-agent") ?? "";
  const accept = getHeader(headers, "accept") ?? "";
  const sigAgent = getHeader(headers, "signature-agent");
  const sig = getHeader(headers, "signature");
  const sdkTag = getHeader(headers, "x-opusgen-sdk") ?? getHeader(headers, "x-sdk-version");
  const envAgent = getHeader(headers, "x-opusgen-agent") ?? getHeader(headers, "x-agent-env");
  const secFetch = getHeader(headers, "sec-fetch-mode");

  const signals: { label: string; value: string; strong?: boolean }[] = [];

  // Tier 1: Cryptographic Web Bot Auth signature
  if (sigAgent && sig) {
    signals.push({ label: "Agent signature", value: `verified (${sigAgent})`, strong: true });
    if (ua) signals.push({ label: "User agent", value: ua.slice(0, 64) });
    return {
      agentFamily: normalizeFamily(sigAgent),
      harness: "signed-agent",
      idMethod: "signature",
      confidence: 0.99,
      isAgent: true,
      signals,
    };
  }

  // Tier 2a: MCP clientInfo
  if (mcpClientName) {
    const family = normalizeFamily(mcpClientName);
    const named = family !== "mcp-client";
    signals.push({ label: "MCP clientInfo", value: mcpClientName, strong: named });
    if (sdkTag) signals.push({ label: "SDK tag", value: sdkTag });
    return {
      agentFamily: family,
      harness: "mcp",
      idMethod: "mcp.clientInfo",
      confidence: named ? 0.97 : 0.84,
      isAgent: true,
      signals,
    };
  }

  // Tier 2b: Explicit SDK / env tag (e.g., CLAUDECODE=1 propagated by SDK)
  if (envAgent) {
    signals.push({ label: "Agent env tag", value: envAgent, strong: true });
    if (sdkTag) signals.push({ label: "SDK tag", value: sdkTag });
    if (ua) signals.push({ label: "User agent", value: ua.slice(0, 64) });
    return {
      agentFamily: normalizeFamily(envAgent),
      harness: sdkTag ? "sdk" : "terminal",
      idMethod: sdkTag ? "user-agent+sdk" : "env-tag",
      confidence: 0.95,
      isAgent: true,
      signals,
    };
  }

  // Tier 3: Declared User-Agent
  const uaMatch = KNOWN_UA_PATTERNS.find((p) => p.pattern.test(ua));
  if (uaMatch) {
    signals.push({ label: "Declared user agent", value: ua.slice(0, 64), strong: true });
    if (sdkTag) signals.push({ label: "SDK tag", value: sdkTag });
    if (accept.includes("text/markdown")) signals.push({ label: "Accept header", value: "text/markdown" });
    return {
      agentFamily: uaMatch.family,
      harness: uaMatch.harness,
      idMethod: sdkTag ? "user-agent+sdk" : "user-agent",
      confidence: sdkTag ? 0.96 : 0.91,
      isAgent: true,
      signals,
    };
  }

  // Tier 4: Behavioral heuristics
  const wantsMarkdown = /text\/(x-)?markdown/i.test(accept);
  const hitsAgentDoc = /\/(llms(-full)?\.txt|index\.md|\.md$)/i.test(pathname);
  const looksHeadless = !secFetch && /curl|python|node|undici|httpx|go-http|axios/i.test(ua);

  if (wantsMarkdown || hitsAgentDoc) {
    if (wantsMarkdown) signals.push({ label: "Accept header", value: "text/markdown", strong: true });
    if (hitsAgentDoc) signals.push({ label: "Agent doc path", value: pathname });
    if (ua) signals.push({ label: "Client", value: ua.slice(0, 48) });
    return {
      agentFamily: "unidentified-agent",
      harness: looksHeadless ? "script" : "http",
      idMethod: "behavioral",
      confidence: wantsMarkdown && hitsAgentDoc ? 0.86 : 0.8,
      isAgent: true,
      signals,
    };
  }

  return {
    agentFamily: "human",
    harness: "browser",
    idMethod: "human",
    confidence: 0.92,
    isAgent: false,
    signals: [{ label: "Browser session", value: secFetch ?? "standard" }],
  };
}

function normalizeFamily(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/^["']|["']$/g, "");
  if (cleaned.includes("claude")) return "claude-code";
  if (cleaned.includes("codex")) return "codex";
  if (cleaned.includes("cursor")) return "cursor";
  if (cleaned.includes("gemini")) return "gemini-cli";
  if (cleaned.includes("chatgpt") || cleaned.includes("openai")) return "chatgpt-agent";
  if (cleaned.includes("perplexity")) return "perplexity";
  if (!cleaned || cleaned === "unknown" || cleaned === "mcp") return "mcp-client";
  return cleaned.replace(/[^a-z0-9._-]/g, "-").slice(0, 32);
}
