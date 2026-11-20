// The demo's ledger. Every number the demo shows is either read from content/landing.ts or
// derived from the tables below, which are sized so they add up to the landing page's figures:
//
//   1,860 agent signups (58% of 3,207) → 1,420 API keys → 610 first working calls (43%) → 92 paid
//   810 accounts stuck between key and working call: 403 on first send 308 (38%), deprecated SDK
//   call 194 (24%), MCP schema mismatch 113 (14%), long tail 195 (24%)
//   92 paid accounts × Pro $20 / Scale $90 / Business $200 = $6,100 new MRR (the "+$6.1k")
//   on top of $32,300 from earlier cohorts = $38.4k agent-sourced MRR
//   Lab run 412: 144 of 200 trials pass (72%); 403-on-first-send fails 36 of them, so fixing it
//   lifts the lab to 180 of 200 (90%)
//
// Postbox, its accounts and every vendor named here are fictional.

import { landing } from "@/content/landing";

export const FUNNEL_AGENTS = ["claude-code", "codex", "cursor", "gemini-cli"] as const;
export type FunnelAgent = (typeof FUNNEL_AGENTS)[number];

/** Every agent the demo identifies. chatgpt-agent and unnamed MCP clients read docs but start no accounts. */
export const AGENTS = [...FUNNEL_AGENTS, "chatgpt-agent", "mcp-client"] as const;
export type AgentId = (typeof AGENTS)[number];

export const isFunnelAgent = (agent: string): agent is FunnelAgent => (FUNNEL_AGENTS as readonly string[]).includes(agent);

export type Surface = "docs" | "api" | "mcp" | "signup" | "billing" | "dashboard";

/** How a request was matched to its agent, strongest first. Confidence follows the method. */
export type IdMethod = "signature" | "mcp.clientInfo" | "user-agent+sdk" | "user-agent";

export const METHOD_CONFIDENCE: Record<IdMethod, number> = {
  signature: 0.99,
  "mcp.clientInfo": 0.97,
  "user-agent+sdk": 0.95,
  "user-agent": 0.89,
};

/** Which methods identify each agent, with weights. Unnamed MCP clients score lower: no product name. */
export const AGENT_METHODS: Record<AgentId, readonly (readonly [IdMethod, number])[]> = {
  "claude-code": [
    ["user-agent+sdk", 0.6],
    ["mcp.clientInfo", 0.4],
  ],
  codex: [["user-agent+sdk", 1]],
  cursor: [
    ["mcp.clientInfo", 0.6],
    ["user-agent", 0.4],
  ],
  "gemini-cli": [
    ["user-agent", 0.55],
    ["mcp.clientInfo", 0.45],
  ],
  "chatgpt-agent": [["signature", 1]],
  "mcp-client": [["mcp.clientInfo", 1]],
};

export const UNNAMED_MCP_CONFIDENCE = 0.84;

export function confidenceFor(agent: AgentId, via: IdMethod) {
  return agent === "mcp-client" ? UNNAMED_MCP_CONFIDENCE : METHOD_CONFIDENCE[via];
}

// ─── Funnel ──────────────────────────────────────────────────────────────────────────────

const { visual: funnelVisual } = landing.how.chapters.revenue;
export const FUNNEL_STEPS = funnelVisual.steps;
export const ALL_AGENTS = funnelVisual.all;

/** [docs read, signup, API key, first working call, paid] for one agent or all of them. */
export function funnelFor(agent: FunnelAgent | typeof ALL_AGENTS): readonly number[] {
  return funnelVisual.series[agent] ?? [0, 0, 0, 0, 0];
}

export function stageCounts(agent: FunnelAgent | typeof ALL_AGENTS) {
  const [docs = 0, signup = 0, key = 0, working = 0, paid = 0] = funnelFor(agent);
  return { docs, signup, key, working, paid, signupOnly: signup - key, stuck: key - working, workingOnly: working - paid };
}

// ─── Failure causes ──────────────────────────────────────────────────────────────────────

export const CLUSTER_IDS = ["403-on-first-send", "deprecated-sdk-call", "mcp-schema-mismatch"] as const;
export type ClusterId = (typeof CLUSTER_IDS)[number];
export type Cause = ClusterId | "other";

/** The three open clusters, in the landing page's order (largest first). */
export const CLUSTER_BASE = landing.how.chapters.lab.visual.clusters.map((cluster, i) => ({
  ...cluster,
  id: CLUSTER_IDS[i] as ClusterId,
}));

/** Accounts stuck between key and first working call, by agent and cause. Sums to 810. */
export const STUCK: Record<FunnelAgent, Record<Cause, number>> = {
  "claude-code": { "403-on-first-send": 105, "deprecated-sdk-call": 80, "mcp-schema-mismatch": 40, other: 67 },
  codex: { "403-on-first-send": 82, "deprecated-sdk-call": 62, "mcp-schema-mismatch": 30, other: 58 },
  cursor: { "403-on-first-send": 86, "deprecated-sdk-call": 32, "mcp-schema-mismatch": 28, other: 48 },
  "gemini-cli": { "403-on-first-send": 35, "deprecated-sdk-call": 20, "mcp-schema-mismatch": 15, other: 22 },
};

export function stuckBy(cause: Cause, agent?: FunnelAgent) {
  if (agent) return STUCK[agent][cause];
  return FUNNEL_AGENTS.reduce((sum, a) => sum + STUCK[a][cause], 0);
}

export const TOTAL_STUCK = stageCounts(ALL_AGENTS).stuck;

// ─── Revenue ─────────────────────────────────────────────────────────────────────────────

export const PLANS = { Pro: 20, Scale: 90, Business: 200 } as const;
export type Plan = keyof typeof PLANS;

/** Paid plans in this cohort, by agent. Sums to 92 accounts and $6,100 MRR. */
export const PLAN_MIX: Record<FunnelAgent, Record<Plan, number>> = {
  "claude-code": { Pro: 25, Scale: 16, Business: 6 },
  codex: { Pro: 12, Scale: 7, Business: 3 },
  cursor: { Pro: 6, Scale: 3, Business: 2 },
  "gemini-cli": { Pro: 7, Scale: 4, Business: 1 },
};

/** Agent-sourced MRR in dollars: today, and before this 30-day cohort converted. */
export const MRR_TOTAL = 38_400;
export const MRR_COHORT = 6_100;
export const MRR_BEFORE = MRR_TOTAL - MRR_COHORT;

/** All-time agent-sourced MRR by agent, in dollars, from the landing page. */
export const MRR_BY_AGENT = Object.fromEntries(
  FUNNEL_AGENTS.map((agent) => [agent, Math.round((funnelVisual.revenue.values[agent] ?? 0) * 1000)]),
) as Record<FunnelAgent, number>;

/**
 * What a working account is worth: the cohort's new MRR over its working accounts ($6,100 / 610).
 * A stuck account that would have worked like the others is worth the same, so the MRR a cause
 * costs is the accounts it blocks × this. 403 on first send: 308 × $10 = $3,080 a month.
 */
export const MRR_PER_WORKING_ACCOUNT = MRR_COHORT / stageCounts(ALL_AGENTS).working;

export function mrrAtRisk(cause: Cause) {
  return stuckBy(cause) * MRR_PER_WORKING_ACCOUNT;
}

// ─── Sessions and signups ────────────────────────────────────────────────────────────────

/** Agent sessions in 30 days, by agent. Sums to the hero's 48,210. */
export const SESSIONS: Record<AgentId, number> = {
  "claude-code": 17_420,
  codex: 11_960,
  cursor: 9_870,
  "gemini-cli": 5_480,
  "chatgpt-agent": 2_310,
  "mcp-client": 1_170,
};

/** Human signups in 30 days. 1,860 agent signups are 58% of 3,207. */
export const HUMAN_SIGNUPS = 1_347;

/** The hero's KPIs and chart, read as-is. */
export const HERO = landing.hero.app;

// ─── Dev-time check: the tables above must agree with the landing page ───────────────────

if (process.env.NODE_ENV !== "production") {
  const problems: string[] = [];
  for (const agent of FUNNEL_AGENTS) {
    const counts = stageCounts(agent);
    const stuck = Object.values(STUCK[agent]).reduce((s, n) => s + n, 0);
    if (stuck !== counts.stuck) problems.push(`${agent}: stuck ${stuck} ≠ ${counts.stuck}`);
    const paid = Object.values(PLAN_MIX[agent]).reduce((s, n) => s + n, 0);
    if (paid !== counts.paid) problems.push(`${agent}: paid ${paid} ≠ ${counts.paid}`);
  }
  const cohortMrr = FUNNEL_AGENTS.reduce(
    (sum, agent) => sum + (Object.entries(PLAN_MIX[agent]) as [Plan, number][]).reduce((s, [plan, n]) => s + PLANS[plan] * n, 0),
    0,
  );
  if (cohortMrr !== MRR_COHORT) problems.push(`cohort MRR ${cohortMrr} ≠ ${MRR_COHORT}`);
  const sessions = Object.values(SESSIONS).reduce((s, n) => s + n, 0);
  if (sessions !== 48_210) problems.push(`sessions ${sessions} ≠ 48,210`);
  if (problems.length) throw new Error(`Demo ledger disagrees with the landing page:\n${problems.join("\n")}`);
}
