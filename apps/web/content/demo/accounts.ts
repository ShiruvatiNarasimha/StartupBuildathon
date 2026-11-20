// Hand-written accounts. The rest of the 1,860 are generated (lib/demo/accounts.ts) around these.
// Each one carries a story the landing page tells:
//   receipt-mailer   the problem section's cursor session: four docs pages, a 403, four retries
//   invoice-bot      the identify chapter's account, acct_8f2c, now paying
//   order-notifier   the hero stream's newest row: claude-code, POST /v1/send, 403
//   digest-worker    codex, stuck on the quickstart's deprecated send() call
//   clinic-reminders gemini-cli, stuck on the MCP schema mismatch
// Times are UTC. `requests` counts requests before the backlog window (content/demo/backlog.ts);
// "live" accounts did everything inside it, so theirs is 0.

import type { Cause, FunnelAgent, IdMethod, Plan } from "@/lib/demo/model";
import { at } from "@/lib/demo/time";

export type FeaturedAccount = {
  id: string;
  name: string;
  agent: FunnelAgent;
  via: IdMethod;
  stage: "signup" | "key" | "working" | "paid";
  cause?: Cause;
  plan?: Plan;
  signupVia: "web" | "api";
  sdk: string;
  signedUpAt: number;
  keyAt?: number;
  firstCallAt?: number;
  paidAt?: number;
  /** Set when the account's history ends before the backlog window starts. */
  lastSeenAt?: number;
  requests: number;
  humans: readonly { at: number; text: string }[];
  live?: boolean;
};

export const featuredAccounts: readonly FeaturedAccount[] = [
  {
    id: "acct_8f2c",
    name: "invoice-bot",
    agent: "claude-code",
    via: "user-agent+sdk",
    stage: "paid",
    plan: "Scale",
    signupVia: "web",
    sdk: "postbox-node 4.2",
    signedUpAt: at(9, 24, 14, 1, 32),
    keyAt: at(9, 24, 14, 2, 14),
    firstCallAt: at(9, 24, 14, 2, 31),
    paidAt: at(9, 29, 10, 12, 4),
    requests: 1_914,
    humans: [{ at: at(9, 29, 10, 4, 51), text: "Signed in to the dashboard and added a card" }],
  },
  {
    id: "acct_17d9",
    name: "team-digest",
    agent: "claude-code",
    via: "mcp.clientInfo",
    stage: "paid",
    plan: "Business",
    signupVia: "api",
    sdk: "MCP",
    signedUpAt: at(9, 15, 9, 41, 5),
    keyAt: at(9, 15, 9, 41, 30),
    firstCallAt: at(9, 15, 9, 42, 2),
    paidAt: at(9, 17, 16, 20, 40),
    requests: 2_486,
    humans: [
      { at: at(9, 17, 16, 12, 9), text: "Signed in and upgraded to Business" },
      { at: at(10, 2, 11, 30, 0), text: "A second person joined the team" },
    ],
  },
  {
    id: "acct_6b14",
    name: "status-pinger",
    agent: "gemini-cli",
    via: "mcp.clientInfo",
    stage: "paid",
    plan: "Pro",
    signupVia: "api",
    sdk: "MCP",
    signedUpAt: at(9, 30, 9, 14, 5),
    keyAt: at(9, 30, 9, 14, 31),
    firstCallAt: at(9, 30, 9, 15, 2),
    paidAt: at(10, 3, 18, 40, 12),
    requests: 642,
    humans: [{ at: at(10, 3, 18, 33, 40), text: "Signed in to the dashboard and added a card" }],
  },
  {
    id: "acct_e52b",
    name: "shop-receipts",
    agent: "codex",
    via: "user-agent+sdk",
    stage: "working",
    signupVia: "web",
    sdk: "postbox-python 2.1",
    signedUpAt: at(10, 6, 20, 11, 48),
    keyAt: at(10, 6, 20, 12, 20),
    firstCallAt: at(10, 6, 20, 13, 41),
    requests: 188,
    humans: [],
  },
  {
    id: "acct_9a03",
    name: "booking-hooks",
    agent: "cursor",
    via: "mcp.clientInfo",
    stage: "working",
    signupVia: "api",
    sdk: "MCP",
    signedUpAt: at(10, 2, 16, 5, 10),
    keyAt: at(10, 2, 16, 5, 33),
    firstCallAt: at(10, 2, 16, 6, 15),
    requests: 231,
    humans: [],
  },
  {
    id: "acct_d2f6",
    name: "clinic-reminders",
    agent: "gemini-cli",
    via: "mcp.clientInfo",
    stage: "key",
    cause: "mcp-schema-mismatch",
    signupVia: "api",
    sdk: "MCP",
    signedUpAt: at(10, 8, 22, 40, 10),
    keyAt: at(10, 8, 22, 40, 31),
    requests: 11,
    humans: [],
  },
  {
    id: "acct_a4e2",
    name: "order-notifier",
    agent: "claude-code",
    via: "user-agent+sdk",
    stage: "key",
    cause: "403-on-first-send",
    signupVia: "web",
    sdk: "postbox-node 4.2",
    signedUpAt: at(10, 9, 14, 0, 12),
    keyAt: at(10, 9, 14, 0, 40),
    requests: 0,
    humans: [],
    live: true,
  },
  {
    id: "acct_51d0",
    name: "digest-worker",
    agent: "codex",
    via: "user-agent+sdk",
    stage: "key",
    cause: "deprecated-sdk-call",
    signupVia: "api",
    sdk: "postbox-node 4.2",
    signedUpAt: at(10, 9, 14, 1, 50),
    keyAt: at(10, 9, 14, 2, 14),
    requests: 0,
    humans: [],
    live: true,
  },
  {
    id: "acct_3e71",
    name: "receipt-mailer",
    agent: "cursor",
    via: "user-agent",
    stage: "key",
    cause: "403-on-first-send",
    signupVia: "api",
    sdk: "postbox-node 4.2",
    signedUpAt: at(10, 9, 14, 2, 2),
    keyAt: at(10, 9, 14, 2, 9),
    requests: 0,
    humans: [],
    live: true,
  },
  {
    id: "acct_c09a",
    name: "waitlist-app",
    agent: "claude-code",
    via: "user-agent",
    stage: "signup",
    signupVia: "web",
    sdk: "postbox-node 4.2",
    signedUpAt: at(10, 9, 14, 2, 37),
    requests: 0,
    humans: [],
    live: true,
  },
];

/** Word lists for generated project names, e.g. "invoice-bot". Fictional, and deliberately plain. */
export const nameParts = {
  first: [
    "invoice", "waitlist", "receipt", "digest", "status", "signup", "alert", "booking", "order", "magic-link",
    "newsletter", "onboarding", "billing", "support", "ticket", "report", "reminder", "event", "launch", "survey",
    "shipping", "review", "quote", "payroll", "roster", "clinic", "lesson", "rental", "garden", "recipe",
    "podcast", "meetup", "hiring", "fleet", "tenant", "pantry", "studio", "transit", "gym", "parcel",
  ],
  second: ["bot", "app", "api", "service", "worker", "mailer", "notifier", "cron", "hooks", "sync", "kit", "hub", "desk", "flow", "queue", "pinger"],
  third: ["dev", "v2", "mvp", "test", "prod", "beta", "next", "lite"],
};


/** People seen on agent-started accounts. Most accounts never see one. */
export const humanEvents = {
  card: "Signed in to the dashboard and added a card",
  dashboard: "Signed in to the dashboard",
  teammate: "A second person joined the team",
  left: "Signed in, opened API keys, then left",
};
