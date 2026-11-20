// The live stream's first three minutes, Oct 9 from 14:00:00 to 14:03:09 UTC. Hand-written so it
// matches the landing page exactly: the twelve rows of the hero's stream are here at the same
// times, and receipt-mailer replays the problem section's cursor session (four docs pages, a new
// account, a 403 on the first send, four retries, the 403 docs page). After 14:03:09 the demo
// generates rows (lib/demo/live.ts).

import type { AgentId, Cause, Surface } from "@/lib/demo/model";

export type BacklogRow = readonly [
  time: string,
  agent: AgentId,
  surface: Surface,
  action: string,
  status: string,
  account: string | null,
  /** Groups anonymous docs reads into one task when no account exists yet. */
  task?: string,
  cause?: Cause,
];

export const backlog: readonly BacklogRow[] = [
  ["14:00:02", "claude-code", "docs", "GET /llms.txt", "200", "acct_a4e2"],
  ["14:00:05", "claude-code", "docs", "GET /docs/quickstart.md", "200", "acct_a4e2"],
  ["14:00:12", "claude-code", "signup", "POST /signup", "201", "acct_a4e2"],
  ["14:00:20", "chatgpt-agent", "docs", "GET /pricing", "200", null, "browse-1"],
  ["14:00:33", "mcp-client", "mcp", "tools/list", "ok", null, "browse-2"],
  ["14:00:40", "claude-code", "api", "POST /v1/api-keys", "201", "acct_a4e2"],
  ["14:00:47", "codex", "api", "POST /v1/send", "202", "acct_e52b"],
  ["14:00:58", "claude-code", "api", "POST /v1/send", "403", "acct_a4e2", undefined, "403-on-first-send"],
  ["14:01:04", "claude-code", "api", "POST /v1/send", "403", "acct_a4e2", undefined, "403-on-first-send"],
  ["14:01:08", "gemini-cli", "docs", "GET /llms.txt", "200", null, "browse-3"],
  ["14:01:15", "claude-code", "docs", "GET /docs/errors/403.md", "200", "acct_a4e2"],
  ["14:01:18", "cursor", "mcp", "tools/call send_email", "ok", "acct_9a03"],
  ["14:01:21", "cursor", "docs", "GET /docs/quickstart.md", "200", "acct_3e71"],
  ["14:01:29", "cursor", "docs", "GET /docs/api/send.md", "200", "acct_3e71"],
  ["14:01:36", "cursor", "docs", "GET /docs/authentication.md", "200", "acct_3e71"],
  ["14:01:40", "codex", "docs", "GET /llms.txt", "200", "acct_51d0"],
  ["14:01:44", "cursor", "docs", "GET /docs/sdks/node.md", "200", "acct_3e71"],
  ["14:01:47", "codex", "docs", "GET /docs/quickstart.md", "200", "acct_51d0"],
  ["14:01:50", "codex", "signup", "POST /v1/accounts", "201", "acct_51d0"],
  ["14:01:52", "chatgpt-agent", "docs", "GET /docs/quickstart.md", "200", null, "browse-1"],
  ["14:01:55", "claude-code", "api", "POST /v1/webhooks", "201", "acct_17d9"],
  ["14:01:58", "claude-code", "docs", "GET /llms.txt", "200", "acct_c09a"],
  ["14:02:02", "cursor", "signup", "POST /v1/accounts", "201", "acct_3e71"],
  ["14:02:06", "gemini-cli", "mcp", "tools/call send_email", "error", "acct_d2f6", undefined, "mcp-schema-mismatch"],
  ["14:02:09", "cursor", "api", "POST /v1/api-keys", "201", "acct_3e71"],
  ["14:02:11", "claude-code", "docs", "GET /docs/quickstart.md", "200", "acct_c09a"],
  ["14:02:14", "codex", "api", "POST /v1/api-keys", "201", "acct_51d0"],
  ["14:02:19", "cursor", "api", "POST /v1/send", "403", "acct_3e71", undefined, "403-on-first-send"],
  ["14:02:20", "cursor", "api", "POST /v1/send", "403", "acct_3e71", undefined, "403-on-first-send"],
  ["14:02:25", "gemini-cli", "mcp", "tools/list", "ok", "acct_6b14"],
  ["14:02:27", "cursor", "api", "POST /v1/send", "403", "acct_3e71", undefined, "403-on-first-send"],
  ["14:02:31", "gemini-cli", "mcp", "tools/call send_email", "ok", "acct_6b14"],
  ["14:02:35", "cursor", "api", "POST /v1/send", "403", "acct_3e71", undefined, "403-on-first-send"],
  ["14:02:37", "claude-code", "signup", "POST /signup", "201", "acct_c09a"],
  ["14:02:42", "codex", "docs", "GET /llms.txt", "200", null, "browse-4"],
  ["14:02:44", "cursor", "api", "POST /v1/send", "403", "acct_3e71", undefined, "403-on-first-send"],
  ["14:02:48", "claude-code", "api", "POST /v1/domains", "201", "acct_8f2c"],
  ["14:02:50", "claude-code", "api", "GET /v1/domains/dom_7c1", "200", "acct_8f2c"],
  ["14:02:53", "cursor", "docs", "GET /docs/errors/403.md", "200", "acct_3e71"],
  ["14:02:58", "gemini-cli", "api", "POST /v1/send", "202", "acct_6b14"],
  ["14:03:04", "codex", "mcp", "tools/list", "ok", "acct_51d0"],
  ["14:03:09", "claude-code", "api", "POST /v1/send", "403", "acct_a4e2", undefined, "403-on-first-send"],
];
