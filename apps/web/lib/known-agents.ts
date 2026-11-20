// User agents of AI agents and AI crawlers we recognize in our own traffic. Our site is customer
// zero: proxy.ts logs every request from these as a structured line.
// Order matters: the first match names the agent.
const KNOWN_AGENTS: readonly [name: string, pattern: RegExp][] = [
  ["ChatGPT-User", /ChatGPT-User/i],
  ["OAI-SearchBot", /OAI-SearchBot/i],
  ["GPTBot", /GPTBot/i],
  ["Claude-User", /Claude-User/i],
  ["Claude-SearchBot", /Claude-SearchBot/i],
  ["ClaudeBot", /ClaudeBot|anthropic-ai/i],
  ["Perplexity-User", /Perplexity-User/i],
  ["PerplexityBot", /PerplexityBot/i],
  ["Google-CloudVertexBot", /Google-CloudVertexBot/i],
  ["MistralAI-User", /MistralAI-User/i],
  ["DuckAssistBot", /DuckAssistBot/i],
  ["Meta-ExternalAgent", /meta-external(agent|fetcher)/i],
  ["Amazonbot", /Amazonbot/i],
  ["Bytespider", /Bytespider/i],
  ["CCBot", /CCBot/i],
  ["cohere-ai", /cohere-ai/i],
];

export type AgentMatch = { name: string; signed: boolean };

export function detectAgent(headers: Headers): AgentMatch | null {
  const ua = headers.get("user-agent") ?? "";
  // Web Bot Auth: signed agents send Signature-Agent with Signature and Signature-Input.
  // We note the claim; verifying the signature is the CDN's job.
  const signed = headers.has("signature-agent") && headers.has("signature");
  const match = KNOWN_AGENTS.find(([, pattern]) => pattern.test(ua));
  if (match) return { name: match[0], signed };
  if (signed) return { name: headers.get("signature-agent") ?? "signed-agent", signed };
  return null;
}

/** True when the Accept header ranks text/markdown at least as high as HTML. */
export function prefersMarkdown(accept: string | null) {
  if (!accept) return false;
  let markdown = 0;
  let html = 0;
  for (const part of accept.split(",")) {
    const [type = "", ...params] = part.trim().toLowerCase().split(";");
    const qParam = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
    const q = qParam ? Number(qParam.slice(2)) : 1;
    if (Number.isNaN(q)) continue;
    if (type === "text/markdown" || type === "text/x-markdown") markdown = Math.max(markdown, q);
    if (type === "text/html" || type === "application/xhtml+xml") html = Math.max(html, q);
  }
  return markdown > 0 && markdown >= html;
}
