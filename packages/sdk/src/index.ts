import { identifyAgent, redactMetadata, type AgentEventInput, type Surface } from "@ledgerline/core";

export type OpusgenClientOptions = {
  ingestUrl: string;
  workspaceId: string;
  apiKey?: string;
  /** Optional custom fetch (defaults to global fetch). */
  fetchImpl?: typeof fetch;
  /** Default false: ignore regular human browser requests unless explicitly enabled. */
  captureHumans?: boolean;
};

/**
 * Detects known coding-agent shell environments when customer SDKs run inside a developer's agent.
 */
export function detectAgentEnv(env: Record<string, string | undefined> = process.env): string | null {
  if (env.CLAUDECODE === "1" || env.CLAUDE_CODE === "1") return "claude-code";
  if (env.CURSOR_AGENT === "1" || env.CURSOR_TRACE_ID) return "cursor";
  if (env.CODEX_CLI === "1" || env.OPENAI_CODEX === "1") return "codex";
  if (env.GEMINI_CLI === "1" || env.GOOGLE_GEMINI_CLI === "1") return "gemini-cli";
  return null;
}

/**
 * Drop-in production telemetry client for docs edges, API gateways, and MCP servers.
 * Never throws or blocks customer requests; PII is redacted before transmission.
 */
export function createOpusgenClient(opts: OpusgenClientOptions) {
  const fetchFn = opts.fetchImpl ?? fetch;

  async function sendBatch(events: AgentEventInput[]): Promise<void> {
    if (events.length === 0) return;
    try {
      await fetchFn(opts.ingestUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(opts.apiKey ? { Authorization: `Bearer ${opts.apiKey}` } : {}),
        },
        body: JSON.stringify({ events }),
        signal: AbortSignal.timeout(2500),
      });
    } catch {
      // Telemetry must never degrade customer request latency or availability.
    }
  }

  function trackRequest(input: {
    headers: Headers | Record<string, string | undefined>;
    method: string;
    pathname: string;
    surface: Surface;
    statusCode: string | number;
    latencyMs?: number;
    accountId?: string | null;
    step?: string | null;
    errorCode?: string | null;
    mcpClientName?: string | null;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    const id = identifyAgent({
      headers: input.headers,
      pathname: input.pathname,
      mcpClientName: input.mcpClientName,
    });

    if (!id.isAgent && !opts.captureHumans) {
      return Promise.resolve();
    }

    const event: AgentEventInput = {
      workspaceId: opts.workspaceId,
      source: "production",
      surface: input.surface,
      agentFamily: id.agentFamily,
      harness: id.harness,
      idMethod: id.idMethod,
      confidence: id.confidence,
      accountId: input.accountId ?? null,
      step: input.step ?? null,
      endpointOrTool: `${input.method.toUpperCase()} ${input.pathname}`,
      method: input.method.toUpperCase(),
      statusCode: String(input.statusCode),
      errorCode: input.errorCode ?? null,
      latencyMs: Math.max(0, Math.round(input.latencyMs ?? 0)),
      tokensUsed: 0,
      revenueCents: 0,
      metadata: redactMetadata({
        signals: id.signals,
        ...input.metadata,
      }),
    };

    return sendBatch([event]);
  }

  /**
   * Wraps an MCP tool handler function so every tool call, error, and clientInfo name is captured.
   */
  function wrapMcpTool<TArgs extends Record<string, unknown>, TResult>(
    toolName: string,
    handler: (args: TArgs, ctx?: { clientName?: string; accountId?: string }) => Promise<TResult>,
  ) {
    return async (args: TArgs, ctx?: { clientName?: string; accountId?: string }): Promise<TResult> => {
      const start = Date.now();
      try {
        const result = await handler(args, ctx);
        void trackRequest({
          headers: {},
          method: "MCP",
          pathname: `tools/call ${toolName}`,
          surface: "mcp",
          statusCode: "ok",
          latencyMs: Date.now() - start,
          accountId: ctx?.accountId ?? null,
          mcpClientName: ctx?.clientName ?? "mcp-client",
          metadata: { argKeys: Object.keys(args) },
        });
        return result;
      } catch (err) {
        void trackRequest({
          headers: {},
          method: "MCP",
          pathname: `tools/call ${toolName}`,
          surface: "mcp",
          statusCode: "error",
          errorCode: err instanceof Error ? err.name : "MCP_TOOL_ERROR",
          latencyMs: Date.now() - start,
          accountId: ctx?.accountId ?? null,
          mcpClientName: ctx?.clientName ?? "mcp-client",
          metadata: { argKeys: Object.keys(args), message: err instanceof Error ? err.message : String(err) },
        });
        throw err;
      }
    };
  }

  return {
    sendBatch,
    trackRequest,
    wrapMcpTool,
    detectAgentEnv,
  };
}
