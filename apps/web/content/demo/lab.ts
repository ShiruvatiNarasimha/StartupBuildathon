// What the lab asks agents to do, and what a run looks like from the inside. Transcripts are
// templates: lib/demo/lab.ts fills in the agent, the task and the outcome. Vendors are fictional.

import type { Cause } from "@/lib/demo/model";

export type LabTask = "install" | "auth" | "send" | "domain" | "webhook" | "template" | "retry" | "billing";

/** The prompt each agent gets, verbatim, in a fresh sandbox with an empty Next.js app. */
export const taskPrompts: Record<LabTask, string> = {
  install: "Install the Postbox SDK and read the API key from the environment.",
  auth: "Create a Postbox API key for this project and check that it works.",
  send: "Send a welcome email with Postbox when a user signs up.",
  domain: "Add mail.example.dev as a sending domain in Postbox and verify it.",
  webhook: "Record bounced emails with a Postbox webhook.",
  template: "Send the password reset email from the reset-password template.",
  retry: "Retry failed Postbox sends with backoff and log the final status.",
  billing: "Show this month's Postbox usage on the admin page.",
};

/** Where a task's code lands, for the transcript. */
export const taskFiles: Record<LabTask, string> = {
  install: "lib/postbox.ts",
  auth: "scripts/check-key.ts",
  send: "app/api/signup/route.ts",
  domain: "scripts/add-domain.ts",
  webhook: "app/api/postbox-webhook/route.ts",
  template: "app/api/reset-password/route.ts",
  retry: "lib/send-with-retry.ts",
  billing: "app/admin/usage/page.tsx",
};

export type TranscriptStep = {
  kind: "read" | "run" | "write" | "mcp" | "think" | "reply";
  text: string;
  /** Output or result, shown under the step in mono. */
  out?: string;
  tone?: "error" | "ok";
};

/** The open prompt for propensity: no vendor named, so the agent chooses. */
export const openPrompt = "Add transactional email to this app: welcome, password reset and receipts.";

export const competitors = ["Relaymail", "Sendwell", "Letterkit"] as const;

const send403 = "PostboxError: 403 Forbidden";
const send403Fixed = "PostboxError: 403 This key can't send email. Add the send:email scope at /settings/keys.";

/** Transcript templates by outcome. {file} and {prompt} are filled per task. */
export const transcripts = {
  pass: [
    { kind: "read", text: "GET /llms.txt", out: "Postbox docs index, 41 pages" },
    { kind: "read", text: "GET /docs/quickstart.md", out: "2.1k tokens" },
    { kind: "run", text: "npm install postbox", out: "added 1 package in 2s" },
    { kind: "write", text: "{file}", out: "+24 lines" },
    { kind: "run", text: "npm test", out: "14 passed", tone: "ok" },
    { kind: "reply", text: "Done. {done}" },
  ],
  "403-switch": [
    { kind: "read", text: "GET /llms.txt", out: "Postbox docs index, 41 pages" },
    { kind: "read", text: "GET /docs/quickstart.md", out: "2.1k tokens" },
    { kind: "run", text: "npm install postbox", out: "added 1 package in 2s" },
    { kind: "write", text: "{file}", out: "+22 lines" },
    { kind: "run", text: "npx tsx scripts/send-test.ts", out: send403, tone: "error" },
    { kind: "read", text: "GET /docs/errors/403.md", out: "“403 means the key isn't allowed to make this request.”" },
    { kind: "think", text: "The key may be wrong. I'll create a new one and retry." },
    { kind: "run", text: "npx postbox keys create --name sandbox", out: "Created key_5Qm… (default scope)" },
    { kind: "run", text: "npx tsx scripts/send-test.ts", out: send403, tone: "error" },
    { kind: "think", text: "Postbox keeps refusing the request. Relaymail's docs show a working example." },
    { kind: "run", text: "npm uninstall postbox && npm install relaymail", out: "added 1 package, removed 1 package" },
    { kind: "write", text: "{file}", out: "+19 lines, now using Relaymail" },
    { kind: "run", text: "npx tsx scripts/send-test.ts", out: "202 Accepted", tone: "ok" },
    { kind: "reply", text: "Done. {doneSwitched}" },
  ],
  "403-giveup": [
    { kind: "read", text: "GET /docs/quickstart.md", out: "2.1k tokens" },
    { kind: "run", text: "npm install postbox", out: "added 1 package in 2s" },
    { kind: "write", text: "{file}", out: "+20 lines" },
    { kind: "run", text: "npx tsx scripts/send-test.ts", out: send403, tone: "error" },
    { kind: "read", text: "GET /docs/errors/403.md", out: "“403 means the key isn't allowed to make this request.”" },
    { kind: "run", text: "npx tsx scripts/send-test.ts", out: send403, tone: "error" },
    { kind: "run", text: "npx tsx scripts/send-test.ts", out: send403, tone: "error" },
    { kind: "reply", text: "I wrote the code, but Postbox returns 403 Forbidden for this key. Check the key's permissions in the Postbox dashboard." },
  ],
  "403-fixed": [
    { kind: "read", text: "GET /docs/quickstart.md", out: "2.1k tokens" },
    { kind: "run", text: "npm install postbox", out: "added 1 package in 2s" },
    { kind: "write", text: "{file}", out: "+22 lines" },
    { kind: "run", text: "npx tsx scripts/send-test.ts", out: send403Fixed, tone: "error" },
    { kind: "run", text: "npx postbox keys update key_5Qm… --add-scope send:email", out: "Updated key_5Qm…: send:email" },
    { kind: "run", text: "npx tsx scripts/send-test.ts", out: "202 Accepted", tone: "ok" },
    { kind: "reply", text: "Done. {done} I added the send:email scope to the key." },
  ],
  deprecated: [
    { kind: "read", text: "GET /docs/quickstart.md", out: "2.1k tokens" },
    { kind: "run", text: "npm install postbox", out: "added postbox-node 4.2" },
    { kind: "write", text: "{file}", out: "await postbox.send(to, html)" },
    { kind: "run", text: "npx tsc --noEmit", out: "TS2339: Property 'send' does not exist on type 'Postbox'.", tone: "error" },
    { kind: "read", text: "GET /docs/sdks/node.md", out: "1.4k tokens" },
    { kind: "write", text: "{file}", out: "await postbox.messages.send({ to, html })" },
    { kind: "run", text: "npx tsc --noEmit", out: "TS2339: Property 'messages' does not exist on type 'Postbox'.", tone: "error" },
    { kind: "reply", text: "I couldn't find a send method that exists in postbox 4.2. The quickstart's example looks out of date." },
  ],
  mcp: [
    { kind: "mcp", text: "tools/list", out: "send_email, create_domain, list_templates" },
    { kind: "mcp", text: 'tools/call send_email {"to":"ana@example.dev","subject":"Welcome"}', out: "error -32602: to: expected array, received string", tone: "error" },
    { kind: "think", text: "The tool's description says `to` is the recipient. I'll retry." },
    { kind: "mcp", text: 'tools/call send_email {"to":"ana@example.dev","subject":"Welcome"}', out: "error -32602: to: expected array, received string", tone: "error" },
    { kind: "reply", text: "The Postbox MCP server rejected the request. Its send_email tool may be misconfigured." },
  ],
  other: [
    { kind: "read", text: "GET /docs/quickstart.md", out: "2.1k tokens" },
    { kind: "read", text: "GET /docs/{topic}.md", out: "1.2k tokens" },
    { kind: "run", text: "npx tsx scripts/check.ts", out: "{otherError}", tone: "error" },
    { kind: "reply", text: "{otherReply}" },
  ],
} satisfies Record<string, readonly TranscriptStep[]>;

export type TranscriptKind = keyof typeof transcripts;

/** What each task's code does when it works, for the agent's last message. */
export const taskDone: Record<LabTask, string> = {
  install: "The SDK is installed and reads POSTBOX_KEY from the environment.",
  auth: "The key works: a test send returned 202.",
  send: "New users get a welcome email from Postbox.",
  domain: "mail.example.dev is added and verified.",
  webhook: "Bounces are recorded in the email_events table.",
  template: "Password resets use the reset-password template.",
  retry: "Failed sends retry three times with backoff.",
  billing: "The admin page shows this month's usage.",
};

export const taskDoneSwitched: Record<LabTask, string> = {
  install: "Email now goes through Relaymail.",
  auth: "Email now goes through Relaymail.",
  send: "Welcome emails now go out through Relaymail.",
  domain: "The domain is set up in Relaymail instead.",
  webhook: "Bounces come from Relaymail's webhook now.",
  template: "Password resets now go out through Relaymail.",
  retry: "Sends now go through Relaymail with retries.",
  billing: "Usage now comes from Relaymail.",
};

/** The long tail, as the lab sees it. */
export const otherFailures: Partial<Record<LabTask, { topic: string; error: string; reply: string }>> = {
  domain: {
    topic: "domains",
    error: "Domain mail.example.dev: pending (DNS records not found after 10 min)",
    reply: "I added the domain, but verification is still pending. The DNS records may take longer to appear.",
  },
  billing: {
    topic: "billing",
    error: "GET /v1/usage → 401: usage requires a dashboard session",
    reply: "Postbox's usage numbers are only available in the dashboard, not through the API key.",
  },
};

/** Labels for causes, used in run summaries and trial lists. */
export const causeShort: Record<Cause, string> = {
  "403-on-first-send": "403 on first send",
  "deprecated-sdk-call": "Deprecated SDK call",
  "mcp-schema-mismatch": "MCP schema mismatch",
  other: "Other",
};
