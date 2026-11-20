// The three open failure clusters, as Opusgen explains them. Numbers come from lib/demo/model.ts
// (accounts) and lib/demo/lab.ts (trials); these are the words around them.

import type { ClusterId } from "@/lib/demo/model";

export type ClusterStep = { label: string; detail: string; tone?: "error" | "lost" };
export type ClusterSource = { kind: "code" | "docs" | "config"; path: string; line?: number; code?: string; note?: string };

export type ClusterCopy = {
  endpoint: string;
  summary: string;
  steps: readonly ClusterStep[];
  sourcesTitle: string;
  sources: readonly ClusterSource[];
  /** Day the cluster first appeared, 0 = Sep 10. */
  firstSeenDay: number;
  /** Which fix pull request addresses it, if one exists or can be drafted. */
  fix: string;
  /** Shown before a fix is drafted. */
  suggestion: string;
};

export const clusterCopy: Record<ClusterId, ClusterCopy> = {
  "403-on-first-send": {
    endpoint: "POST /v1/send",
    summary:
      "New API keys only have the read scope. The first send returns `403 Forbidden` and says nothing about scopes, so agents retry with the same key, then switch to another email API.",
    steps: [
      { label: "The agent creates a key", detail: "POST /v1/api-keys → 201 · scope: read" },
      { label: "The first send is refused", detail: 'POST /v1/send → 403 {"error":"Forbidden"}', tone: "error" },
      { label: "It retries with the same key", detail: "4 retries in 25 s, median", tone: "error" },
      { label: "It reads the 403 docs page", detail: "GET /docs/errors/403.md · no mention of scopes" },
      { label: "It leaves", detail: "Switches vendors or reports the error", tone: "lost" },
    ],
    sourcesTitle: "Where it comes from",
    sources: [
      { kind: "code", path: "src/errors.ts", line: 48, code: 'throw new ApiError(403, "Forbidden");' },
      { kind: "docs", path: "/docs/errors/403.md", note: "Explains 403 in general. Doesn't say how to add a scope." },
      { kind: "config", path: "Default key scope", note: "read" },
    ],
    firstSeenDay: 2,
    fix: "214",
    suggestion: "Name the missing scope in the 403 and link to the page that adds it.",
  },
  "deprecated-sdk-call": {
    endpoint: "postbox.send()",
    summary:
      "The quickstart still calls `postbox.send(to, html)`, which postbox-node 4 removed. Agents copy it, the build fails, and they stop before they ever call the API.",
    steps: [
      { label: "The agent reads the quickstart", detail: "GET /docs/quickstart.md" },
      { label: "It copies the send call", detail: "await postbox.send(to, html)" },
      { label: "The build fails", detail: "TS2339: Property 'send' does not exist", tone: "error" },
      { label: "It guesses other method names", detail: "postbox.messages.send, postbox.mail.send", tone: "error" },
      { label: "It stops before the API", detail: "Production sees a key and no send", tone: "lost" },
    ],
    sourcesTitle: "Where it comes from",
    sources: [
      { kind: "docs", path: "/docs/quickstart.md", line: 31, code: "await postbox.send(to, html);" },
      { kind: "docs", path: "/docs/sdks/node.md", note: "Doesn't mention that send() was removed in 4.0." },
    ],
    firstSeenDay: 0,
    fix: "215",
    suggestion: "Update the quickstart to postbox.emails.send() and note the 4.0 change in the Node SDK page.",
  },
  "mcp-schema-mismatch": {
    endpoint: "tools/call send_email",
    summary:
      "The MCP tool declares `to` as a list of addresses. Agents pass one address as a string, the call fails validation, and the error doesn't say what shape it wants.",
    steps: [
      { label: "The agent lists the tools", detail: "tools/list → send_email, create_domain, list_templates" },
      { label: "It sends to one address", detail: '{"to":"ana@example.dev"}' },
      { label: "Validation fails", detail: "-32602 to: expected array, received string", tone: "error" },
      { label: "It retries the same call", detail: "Same arguments, same error", tone: "error" },
      { label: "It reports the server as broken", detail: "No email sent", tone: "lost" },
    ],
    sourcesTitle: "Where it comes from",
    sources: [{ kind: "code", path: "mcp/tools/send-email.ts", line: 12, code: "to: z.array(z.string().email())," }],
    firstSeenDay: 1,
    fix: "216",
    suggestion: "Accept one address or a list in send_email, and describe the field.",
  },
};

/** The long tail behind the "24%": smaller causes, not yet worth a cluster. */
export const longTail = [
  { label: "Domain never verified", accounts: 61 },
  { label: "Rate limited on a burst send", accounts: 48 },
  { label: "Webhook URL rejected", accounts: 44 },
  { label: "Called the EU endpoint with a US key", accounts: 42 },
] as const;
