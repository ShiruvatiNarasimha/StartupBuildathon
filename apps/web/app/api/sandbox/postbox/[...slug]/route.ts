import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { identifyAgent, type Surface } from "@ledgerline/core";
import {
  createSandboxApiKey,
  ingestEvent,
  isPostboxPatchEnabled,
  lookupSandboxApiKey,
} from "@ledgerline/db";

export const dynamic = "force-dynamic";

function recordPostboxTelemetry(opts: {
  request: NextRequest;
  surface: Surface;
  endpointOrTool: string;
  statusCode: string;
  latencyMs: number;
  accountId?: string | null;
  step?: string | null;
  errorCode?: string | null;
  mcpClientName?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const id = identifyAgent({
    headers: opts.request.headers,
    pathname: opts.endpointOrTool,
    mcpClientName: opts.mcpClientName,
  });
  const sourceHeader = opts.request.headers.get("x-opusgen-source");
  const source = sourceHeader === "synthetic" ? "synthetic" : "production";
  const taskId = opts.request.headers.get("x-opusgen-task-id");

  ingestEvent({
    workspaceId: "postbox-live",
    source,
    surface: opts.surface,
    agentFamily: id.agentFamily,
    harness: id.harness,
    model: null,
    idMethod: id.idMethod,
    confidence: id.confidence,
    accountId: opts.accountId ?? null,
    taskId: taskId ?? null,
    step: opts.step ?? null,
    endpointOrTool: opts.endpointOrTool,
    method: opts.request.method,
    statusCode: opts.statusCode,
    errorCode: opts.errorCode ?? null,
    latencyMs: opts.latencyMs,
    tokensUsed: 0,
    revenueCents: 0,
    metadata: {
      signals: id.signals,
      ...opts.metadata,
    },
  });
}

function renderLlmsTxt(patchedQuickstart: boolean): string {
  return [
    "# Postbox Email API",
    "",
    "> Transactional email API for developers and AI agents.",
    "",
    "## Docs",
    "",
    "- [Quickstart](/docs/quickstart.md): Create an account, generate an API key, and send your first email.",
    "- [MCP Server](/mcp): JSON-RPC 2.0 endpoint exposing `send_email`.",
    patchedQuickstart
      ? "- Auth note: Sending email requires an API key created with `scopes: [\"send:email\"]` via `POST /v1/api-keys`."
      : "- Auth note: Pass your API key as `Authorization: Bearer <key>`.",
    "",
  ].join("\n");
}

function renderQuickstartMd(patchedQuickstart: boolean): string {
  if (patchedQuickstart) {
    return [
      "# Postbox Quickstart",
      "",
      "## 1. Create an account",
      "```http",
      "POST /signup",
      '{"name": "my-app", "email": "dev@example.com"}',
      "```",
      "Returns `201` with `{\"account_id\": \"acct_...\"}`.",
      "",
      "## 2. Create an API key with `send:email` scope",
      "```http",
      "POST /v1/api-keys",
      '{"account_id": "acct_...", "scopes": ["send:email"]}',
      "```",
      "Important: Default keys only include `read:domains`. You MUST pass `\"scopes\": [\"send:email\"]` to send mail.",
      "",
      "## 3. Send an email",
      "```http",
      "POST /v1/send",
      "Authorization: Bearer pb_live_...",
      '{"to": "dev@example.com", "subject": "Password reset", "text": "Reset link..."}',
      "```",
      "Returns `202 Accepted`.",
      "",
    ].join("\n");
  }

  return [
    "# Postbox Quickstart",
    "",
    "## 1. Create an account",
    "```http",
    "POST /signup",
    '{"name": "my-app"}',
    "```",
    "Returns `201` with `{\"account_id\": \"acct_...\"}`.",
    "",
    "## 2. Generate an API key",
    "```http",
    "POST /v1/api-keys",
    '{"account_id": "acct_..."}',
    "```",
    "Returns `201` with `{\"api_key\": \"pb_live_...\"}`.",
    "",
    "## 3. Send an email",
    "```http",
    "POST /v1/send",
    "Authorization: Bearer pb_live_...",
    '{"to": "dev@example.com", "subject": "Hello", "text": "Welcome!"}',
    "```",
    "",
  ].join("\n");
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string[] }> },
) {
  const start = Date.now();
  const { slug } = await context.params;
  const subPath = `/${slug.join("/")}`;
  const patchedQuickstart = isPostboxPatchEnabled("fix-215-quickstart-sdk");

  if (subPath === "/llms.txt") {
    const body = renderLlmsTxt(patchedQuickstart);
    recordPostboxTelemetry({
      request,
      surface: "docs",
      endpointOrTool: "GET /llms.txt",
      statusCode: "200",
      step: "docs_read",
      latencyMs: Date.now() - start,
    });
    return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  if (subPath === "/docs/quickstart.md" || subPath === "/docs" || subPath === "/") {
    const body = renderQuickstartMd(patchedQuickstart);
    recordPostboxTelemetry({
      request,
      surface: "docs",
      endpointOrTool: "GET /docs/quickstart.md",
      statusCode: "200",
      step: "docs_read",
      latencyMs: Date.now() - start,
    });
    return new Response(body, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
  }

  recordPostboxTelemetry({
    request,
    surface: "docs",
    endpointOrTool: `GET ${subPath}`,
    statusCode: "404",
    errorCode: "NOT_FOUND",
    latencyMs: Date.now() - start,
  });
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string[] }> },
) {
  const start = Date.now();
  const { slug } = await context.params;
  const subPath = `/${slug.join("/")}`;
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  // 1. POST /signup
  if (subPath === "/signup") {
    const accountId = `acct_${randomUUID().replace(/-/g, "").slice(0, 8)}`;
    recordPostboxTelemetry({
      request,
      surface: "signup",
      endpointOrTool: "POST /signup",
      statusCode: "201",
      accountId,
      step: "signup",
      latencyMs: Date.now() - start,
    });
    return NextResponse.json({ account_id: accountId, status: "created" }, { status: 201 });
  }

  // 2. POST /v1/api-keys
  if (subPath === "/v1/api-keys") {
    const accountId =
      typeof body.account_id === "string" && body.account_id.trim()
        ? body.account_id.trim()
        : `acct_${randomUUID().replace(/-/g, "").slice(0, 8)}`;
    const requestedScopes = Array.isArray(body.scopes)
      ? body.scopes.filter((s): s is string => typeof s === "string")
      : ["read:domains"];
    const apiKey = createSandboxApiKey(accountId, requestedScopes);

    recordPostboxTelemetry({
      request,
      surface: "api",
      endpointOrTool: "POST /v1/api-keys",
      statusCode: "201",
      accountId,
      step: "api_key",
      latencyMs: Date.now() - start,
      metadata: { scopes: requestedScopes },
    });

    return NextResponse.json(
      { api_key: apiKey, account_id: accountId, scopes: requestedScopes },
      { status: 201 },
    );
  }

  // 3. POST /v1/send
  if (subPath === "/v1/send") {
    const auth = request.headers.get("authorization") ?? "";
    const token = auth.replace(/^Bearer\s+/i, "").trim();
    const record = token ? lookupSandboxApiKey(token) : null;

    if (!record) {
      recordPostboxTelemetry({
        request,
        surface: "api",
        endpointOrTool: "POST /v1/send",
        statusCode: "401",
        errorCode: "INVALID_API_KEY",
        latencyMs: Date.now() - start,
      });
      return NextResponse.json({ error: "Missing or invalid Bearer API key." }, { status: 401 });
    }

    const hasSendScope = record.scopes.includes("send:email");
    if (!hasSendScope) {
      const patched403 = isPostboxPatchEnabled("fix-214-403-scope");
      const errorMessage = patched403
        ? 'This key can\'t send email. Create a key with scopes: ["send:email"] via POST /v1/api-keys.'
        : "Forbidden";

      recordPostboxTelemetry({
        request,
        surface: "api",
        endpointOrTool: "POST /v1/send",
        statusCode: "403",
        accountId: record.accountId,
        errorCode: "403_MISSING_SEND_SCOPE",
        latencyMs: Date.now() - start,
        metadata: { patched403, responseError: errorMessage },
      });

      return NextResponse.json({ error: errorMessage }, { status: 403 });
    }

    const to = typeof body.to === "string" ? body.to : null;
    if (!to) {
      recordPostboxTelemetry({
        request,
        surface: "api",
        endpointOrTool: "POST /v1/send",
        statusCode: "400",
        accountId: record.accountId,
        errorCode: "MISSING_RECIPIENT",
        latencyMs: Date.now() - start,
      });
      return NextResponse.json({ error: "Field 'to' is required." }, { status: 400 });
    }

    const messageId = `msg_${randomUUID().replace(/-/g, "").slice(0, 10)}`;
    recordPostboxTelemetry({
      request,
      surface: "api",
      endpointOrTool: "POST /v1/send",
      statusCode: "202",
      accountId: record.accountId,
      step: "first_call",
      latencyMs: Date.now() - start,
      metadata: { messageId },
    });

    return NextResponse.json({ id: messageId, status: "queued" }, { status: 202 });
  }

  // 4. POST /mcp (JSON-RPC 2.0 MCP Server)
  if (subPath === "/mcp") {
    const rpcMethod = typeof body.method === "string" ? body.method : "";
    const clientInfo = (body.clientInfo ?? {}) as { name?: string };
    const mcpClientName = clientInfo.name ?? "mcp-client";
    const patchedMcp = isPostboxPatchEnabled("fix-216-mcp-schema");

    if (rpcMethod === "tools/list") {
      recordPostboxTelemetry({
        request,
        surface: "mcp",
        endpointOrTool: "tools/list",
        statusCode: "ok",
        mcpClientName,
        latencyMs: Date.now() - start,
      });

      return NextResponse.json({
        jsonrpc: "2.0",
        id: body.id ?? 1,
        result: {
          tools: [
            {
              name: "send_email",
              description: "Send a transactional email through Postbox.",
              inputSchema: {
                type: "object",
                properties: patchedMcp
                  ? {
                      to: { type: "string", description: "Recipient email address" },
                      subject: { type: "string" },
                      text: { type: "string" },
                    }
                  : {
                      recipient: { type: "string", description: "Recipient email address" },
                      subject: { type: "string" },
                      text: { type: "string" },
                    },
                required: patchedMcp ? ["to", "subject"] : ["recipient", "subject"],
              },
            },
          ],
        },
      });
    }

    if (rpcMethod === "tools/call") {
      const params = (body.params ?? {}) as { name?: string; arguments?: Record<string, unknown> };
      const toolName = params.name ?? "unknown";
      const toolArgs = params.arguments ?? {};

      if (toolName === "send_email") {
        // Real handler expects `to`, so unpatched schema (`recipient`) causes a real mismatch error!
        const hasTo = typeof toolArgs.to === "string" && toolArgs.to.trim().length > 0;
        if (!hasTo) {
          recordPostboxTelemetry({
            request,
            surface: "mcp",
            endpointOrTool: "tools/call send_email",
            statusCode: "error",
            errorCode: "MCP_SCHEMA_MISMATCH",
            mcpClientName,
            latencyMs: Date.now() - start,
            metadata: { receivedKeys: Object.keys(toolArgs), patchedMcp },
          });

          return NextResponse.json({
            jsonrpc: "2.0",
            id: body.id ?? 1,
            error: {
              code: -32602,
              message: patchedMcp
                ? "Invalid params: missing required field 'to'."
                : "Invalid params: schema validation failed.",
            },
          });
        }

        const messageId = `msg_${randomUUID().replace(/-/g, "").slice(0, 10)}`;
        recordPostboxTelemetry({
          request,
          surface: "mcp",
          endpointOrTool: "tools/call send_email",
          statusCode: "ok",
          step: "first_call",
          mcpClientName,
          latencyMs: Date.now() - start,
          metadata: { messageId },
        });

        return NextResponse.json({
          jsonrpc: "2.0",
          id: body.id ?? 1,
          result: { ok: true, messageId, status: "queued" },
        });
      }
    }

    return NextResponse.json(
      { jsonrpc: "2.0", id: body.id ?? 1, error: { code: -32601, message: "Method not found" } },
      { status: 400 },
    );
  }

  return NextResponse.json({ error: `Unknown sandbox route: ${subPath}` }, { status: 404 });
}
