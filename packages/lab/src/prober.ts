import type { SurfaceProbeCheck, SurfaceProbeResult } from "@ledgerline/core";

const MAX_BYTES = 180_000;
const FETCH_TIMEOUT_MS = 8_000;

function estimateTokens(text: string): number {
  return Math.max(1, Math.round(text.length / 4));
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function assertSafeExternalUrl(rawUrl: string, allowLocalhost = false): URL {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }
  const host = parsed.hostname.toLowerCase();
  const isLocal =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.endsWith(".local") ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === "169.254.169.254";

  if (isLocal && !allowLocalhost) {
    throw new Error("Private or loopback addresses cannot be audited as external URLs.");
  }
  return parsed;
}

async function fetchSnippet(
  url: string,
  accept: string,
  userAgent = "Opusgen-Lab-Gemini/1.0 (+https://opusgen.dev)",
): Promise<{
  status: number | null;
  contentType: string | null;
  body: string;
  bytes: number;
  latencyMs: number;
  error?: string;
}> {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Accept: accept,
        "User-Agent": userAgent,
      },
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const raw = await res.text();
    const body = raw.slice(0, MAX_BYTES);
    return {
      status: res.status,
      contentType: res.headers.get("content-type"),
      body,
      bytes: Buffer.byteLength(raw, "utf8"),
      latencyMs: Date.now() - start,
    };
  } catch (err) {
    return {
      status: null,
      contentType: null,
      body: "",
      bytes: 0,
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Probes any target developer docs/API URL the way coding agents actually discover software:
 * HTML vs Markdown content negotiation, /llms.txt, /llms-full.txt, OpenAPI spec, 404 dead-ends,
 * and token bloat ratio.
 */
export async function probeTargetSurface(
  targetUrl: string,
  opts?: { allowLocalhost?: boolean; basePath?: string },
): Promise<SurfaceProbeResult> {
  const parsed = assertSafeExternalUrl(targetUrl, opts?.allowLocalhost ?? false);
  const origin = parsed.origin;
  const basePrefix = opts?.basePath ? `${origin}${opts.basePath.replace(/\/$/, "")}` : origin;

  const [htmlRes, mdRes, llmsRes, llmsFullRes, openApiRes] = await Promise.all([
    fetchSnippet(parsed.toString(), "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8"),
    fetchSnippet(parsed.toString(), "text/markdown, text/plain;q=0.9, text/html;q=0.5"),
    fetchSnippet(`${basePrefix}/llms.txt`, "text/plain, text/markdown, */*"),
    fetchSnippet(`${basePrefix}/llms-full.txt`, "text/plain, text/markdown, */*"),
    fetchSnippet(`${basePrefix}/openapi.json`, "application/json, */*"),
  ]);

  const htmlTokens = htmlRes.body ? estimateTokens(htmlRes.body) : 0;
  const mdContentType = (mdRes.contentType ?? "").toLowerCase();
  const bodyLooksMarkdown =
    mdRes.status === 200 &&
    mdRes.body.length > 0 &&
    (mdContentType.includes("markdown") ||
      mdContentType.includes("text/plain") ||
      (!mdRes.body.trimStart().startsWith("<!") && !mdRes.body.trimStart().startsWith("<html")));

  const markdownTokens = bodyLooksMarkdown ? estimateTokens(mdRes.body) : null;
  const cleanedText = stripHtmlToText(htmlRes.body);
  const cleanedTokens = cleanedText ? estimateTokens(cleanedText) : 0;

  const effectiveCleanTokens = markdownTokens ?? cleanedTokens;
  const tokenInflationRatio =
    htmlTokens > 0 && effectiveCleanTokens > 0
      ? Math.round((htmlTokens / effectiveCleanTokens) * 10) / 10
      : null;

  const hasLlmsTxt =
    llmsRes.status === 200 &&
    llmsRes.body.trim().length > 20 &&
    !llmsRes.body.trimStart().startsWith("<!") &&
    !llmsRes.body.trimStart().startsWith("<html");

  const hasLlmsFullTxt =
    llmsFullRes.status === 200 &&
    llmsFullRes.body.trim().length > 40 &&
    !llmsFullRes.body.trimStart().startsWith("<!") &&
    !llmsFullRes.body.trimStart().startsWith("<html");

  const hasOpenApiSpec =
    openApiRes.status === 200 &&
    (openApiRes.contentType?.includes("json") || openApiRes.body.trimStart().startsWith("{")) &&
    openApiRes.body.includes("paths");

  const checks: SurfaceProbeCheck[] = [
    {
      url: parsed.toString(),
      label: "Primary URL (HTML)",
      status: htmlRes.status,
      contentType: htmlRes.contentType,
      bytes: htmlRes.bytes,
      estimatedTokens: htmlTokens,
      ok: htmlRes.status !== null && htmlRes.status >= 200 && htmlRes.status < 400,
      latencyMs: htmlRes.latencyMs,
      note: htmlRes.error
        ? `Fetch error: ${htmlRes.error}`
        : htmlTokens > 15_000
          ? `Heavy HTML payload (~${htmlTokens.toLocaleString()} tokens)`
          : "Reachable",
    },
    {
      url: parsed.toString(),
      label: "Accept: text/markdown",
      status: mdRes.status,
      contentType: mdRes.contentType,
      bytes: mdRes.bytes,
      estimatedTokens: markdownTokens ?? htmlTokens,
      ok: bodyLooksMarkdown,
      latencyMs: mdRes.latencyMs,
      note: bodyLooksMarkdown
        ? `Served clean Markdown (~${markdownTokens?.toLocaleString()} tokens)`
        : "Ignored Accept: text/markdown and returned HTML",
    },
    {
      url: `${basePrefix}/llms.txt`,
      label: "/llms.txt index",
      status: llmsRes.status,
      contentType: llmsRes.contentType,
      bytes: llmsRes.bytes,
      estimatedTokens: hasLlmsTxt ? estimateTokens(llmsRes.body) : 0,
      ok: hasLlmsTxt,
      latencyMs: llmsRes.latencyMs,
      note: hasLlmsTxt ? "Machine-readable docs index present" : "Missing /llms.txt (agents must crawl links blindly)",
    },
    {
      url: `${basePrefix}/llms-full.txt`,
      label: "/llms-full.txt",
      status: llmsFullRes.status,
      contentType: llmsFullRes.contentType,
      bytes: llmsFullRes.bytes,
      estimatedTokens: hasLlmsFullTxt ? estimateTokens(llmsFullRes.body) : 0,
      ok: hasLlmsFullTxt,
      latencyMs: llmsFullRes.latencyMs,
      note: hasLlmsFullTxt ? "Full single-file Markdown docs available" : "Not published",
    },
    {
      url: `${basePrefix}/openapi.json`,
      label: "/openapi.json spec",
      status: openApiRes.status,
      contentType: openApiRes.contentType,
      bytes: openApiRes.bytes,
      estimatedTokens: hasOpenApiSpec ? estimateTokens(openApiRes.body) : 0,
      ok: hasOpenApiSpec,
      latencyMs: openApiRes.latencyMs,
      note: hasOpenApiSpec ? "OpenAPI schema discoverable at root" : "No OpenAPI JSON at root",
    },
  ];

  const deadEndCount = checks.filter((c) => c.status === 404 || c.status === 403 || c.status === null).length;

  const docsExcerpt = (bodyLooksMarkdown ? mdRes.body : cleanedText).slice(0, 6_000);
  const llmsTxtExcerpt = hasLlmsTxt ? llmsRes.body.slice(0, 3_000) : null;

  return {
    targetUrl: parsed.toString(),
    origin,
    probedAt: new Date().toISOString(),
    hasLlmsTxt,
    hasLlmsFullTxt,
    supportsMarkdownNegotiation: bodyLooksMarkdown,
    hasOpenApiSpec,
    htmlTokens,
    markdownTokens,
    tokenInflationRatio,
    deadEndCount,
    checks,
    docsExcerpt,
    llmsTxtExcerpt,
  };
}
