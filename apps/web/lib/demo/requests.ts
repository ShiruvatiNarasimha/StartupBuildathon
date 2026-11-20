// What Opusgen shows about one request: the signals that identified its agent, and the response
// it got. Strings come from content/demo/copy.ts; this file decides which apply.

import { demoCopy } from "@/content/demo/copy";
import { ACCOUNTS_BY_ID } from "./accounts";
import type { Req } from "./live";

const { headers, bodies } = demoCopy.live;

export type Signal = { label: string; value: string; decisive: boolean };

export function signalsFor(req: Req): Signal[] {
  const ua = { label: headers.labels.userAgent, value: headers.userAgent[req.agent] ?? "", decisive: false };
  if (req.agent === "chatgpt-agent") return [{ label: headers.labels.signature, value: headers.signatureAgent, decisive: true }, ua];
  if (req.surface === "mcp") {
    return [{ label: headers.labels.mcp, value: headers.mcpClient(req.agent), decisive: true }, ua];
  }
  const account = req.account ? ACCOUNTS_BY_ID.get(req.account) : undefined;
  if (req.surface === "api" && account && account.sdk !== "MCP") {
    return [
      { ...ua, decisive: true },
      { label: headers.labels.sdk, value: headers.sdk(account.sdk), decisive: true },
    ];
  }
  return [{ ...ua, decisive: true }, { label: "Accept", value: "text/markdown, text/plain", decisive: false }];
}

const fill = (template: string, id: string) => template.replace("%ID%", id);

/** The response body, as recorded (truncated in the UI). */
export function responseFor(req: Req) {
  const suffix = req.account?.slice(5) ?? "9d2e";
  const { action, status } = req;
  if (status === "403") return req.scoped ? bodies.forbiddenFixed : bodies.forbidden;
  if (status === "404") return bodies.notFound;
  if (status === "error") return bodies.mcpError;
  if (action === "tools/list") return bodies.tools;
  if (action.startsWith("tools/call")) return bodies.mcpOk;
  if (action.startsWith("GET /docs") || action === "GET /llms.txt" || action === "GET /pricing") return bodies.docs;
  if (action === "POST /v1/api-keys") return fill(bodies.key, `key_${suffix}`);
  if (action.startsWith("PATCH /v1/api-keys")) return fill(bodies.keyScoped, `key_${suffix}`);
  if (action === "POST /signup" || action === "POST /v1/accounts") return fill(bodies.account, req.created ?? req.account ?? `acct_${suffix}`);
  if (action === "POST /v1/domains") return fill(bodies.domain, "dom_7c1");
  if (action.startsWith("GET /v1/domains") || action.endsWith("/verify")) return fill(bodies.domainVerified, action.split("/")[3] ?? "dom_7c1");
  if (action === "POST /v1/webhooks") return bodies.webhook;
  if (action === "GET /v1/templates") return bodies.templates;
  return bodies.accepted;
}
