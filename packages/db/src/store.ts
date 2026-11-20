import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import {
  AgentEventInputSchema,
  redactMetadata,
  redactText,
  type AccountRecord,
  type AgentEvent,
  type AgentEventInput,
  type AgentReportRecord,
  type IdMethod,
  type PostboxPatchId,
  type PostboxPatchState,
} from "@ledgerline/core";
import { streamToBigQuery } from "./bigquery";
import { getEventBus } from "./bus";
import { initDatabase } from "./schema";

const globalForDb = globalThis as typeof globalThis & { __opusgenDb?: DatabaseSync };

function db(): DatabaseSync {
  if (!globalForDb.__opusgenDb) {
    globalForDb.__opusgenDb = initDatabase();
  }
  return globalForDb.__opusgenDb;
}

const STAGE_RANK: Record<AccountRecord["stage"], number> = {
  docs: 0,
  signup: 1,
  api_key: 2,
  working: 3,
  paid: 4,
};

function inferStage(event: AgentEvent): AccountRecord["stage"] | null {
  if (event.surface === "billing" || event.revenueCents > 0) return "paid";
  if (event.step === "first_call" || (event.surface === "api" && /^2\d\d$/.test(event.statusCode) && event.endpointOrTool.includes("/send"))) {
    return "working";
  }
  if (event.surface === "mcp" && event.statusCode === "ok" && event.endpointOrTool.includes("send_email")) {
    return "working";
  }
  if (event.step === "api_key" || event.endpointOrTool.includes("/api-keys")) return "api_key";
  if (event.surface === "signup" || event.endpointOrTool.includes("/signup")) return "signup";
  if (event.surface === "docs") return "docs";
  return null;
}

export function ingestEvent(raw: AgentEventInput): AgentEvent {
  const parsed = AgentEventInputSchema.parse(raw);
  const event: AgentEvent = {
    eventId: parsed.eventId ?? `evt_${randomUUID().replace(/-/g, "").slice(0, 14)}`,
    ts: parsed.ts ?? new Date().toISOString(),
    workspaceId: parsed.workspaceId,
    source: parsed.source,
    surface: parsed.surface,
    agentFamily: parsed.agentFamily,
    harness: parsed.harness ?? null,
    model: parsed.model ?? null,
    idMethod: parsed.idMethod,
    confidence: parsed.confidence,
    accountId: parsed.accountId ?? null,
    taskId: parsed.taskId ?? null,
    step: parsed.step ?? null,
    endpointOrTool: redactText(parsed.endpointOrTool),
    method: parsed.method,
    statusCode: parsed.statusCode,
    errorCode: parsed.errorCode ?? null,
    latencyMs: parsed.latencyMs,
    tokensUsed: parsed.tokensUsed,
    revenueCents: parsed.revenueCents,
    metadata: redactMetadata(parsed.metadata),
  };

  const conn = db();
  conn
    .prepare(
      `INSERT INTO agent_events (
        event_id, ts, workspace_id, source, surface, agent_family, harness, model,
        id_method, confidence, account_id, task_id, step, endpoint_or_tool, method,
        status_code, error_code, latency_ms, tokens_used, revenue_cents, metadata_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      event.eventId,
      event.ts,
      event.workspaceId,
      event.source,
      event.surface,
      event.agentFamily,
      event.harness,
      event.model,
      event.idMethod,
      event.confidence,
      event.accountId,
      event.taskId,
      event.step,
      event.endpointOrTool,
      event.method,
      event.statusCode,
      event.errorCode,
      event.latencyMs,
      event.tokensUsed,
      event.revenueCents,
      JSON.stringify(event.metadata),
    );

  // First-touch account-level attribution: label account on creation, preserve through billing.
  if (event.accountId) {
    upsertAccountFromEvent(conn, event);
  }

  getEventBus().emit({ kind: "telemetry", event });
  void streamToBigQuery([event]);

  return event;
}

function upsertAccountFromEvent(conn: DatabaseSync, event: AgentEvent) {
  const accountId = event.accountId;
  if (!accountId) return;

  const existing = conn
    .prepare("SELECT account_id, stage, mrr_cents, last_error FROM accounts WHERE account_id = ?")
    .get(accountId) as { account_id: string; stage: AccountRecord["stage"]; mrr_cents: number; last_error: string | null } | undefined;

  const nextStage = inferStage(event);
  const isError = /^[45]\d\d$/.test(event.statusCode) || event.statusCode === "error";
  const errorLabel = isError ? `${event.statusCode} ${event.endpointOrTool}` : null;

  if (!existing) {
    const isAgent = event.agentFamily !== "human";
    conn
      .prepare(
        `INSERT INTO accounts (
          account_id, workspace_id, name, origin_agent, origin_method, origin_confidence,
          agent_originated, created_at, stage, mrr_cents, last_error, last_seen_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        accountId,
        event.workspaceId,
        accountId,
        event.agentFamily,
        event.idMethod,
        event.confidence,
        isAgent ? 1 : 0,
        event.ts,
        nextStage ?? "signup",
        event.revenueCents,
        errorLabel,
        event.ts,
      );
    return;
  }

  const promotedStage =
    nextStage && STAGE_RANK[nextStage] > STAGE_RANK[existing.stage] ? nextStage : existing.stage;
  const newMrr = existing.mrr_cents + event.revenueCents;
  const nextError = errorLabel ?? (promotedStage === "working" || promotedStage === "paid" ? null : existing.last_error);

  conn
    .prepare("UPDATE accounts SET stage = ?, mrr_cents = ?, last_error = ?, last_seen_at = ? WHERE account_id = ?")
    .run(promotedStage, newMrr, nextError, event.ts, accountId);
}

export function listEvents(opts?: { workspaceId?: string; limit?: number; surface?: string; status?: string }): AgentEvent[] {
  const conn = db();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (opts?.workspaceId) {
    clauses.push("workspace_id = ?");
    params.push(opts.workspaceId);
  }
  if (opts?.surface) {
    clauses.push("surface = ?");
    params.push(opts.surface);
  }
  if (opts?.status) {
    clauses.push("status_code = ?");
    params.push(opts.status);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const limit = Math.min(Math.max(opts?.limit ?? 100, 1), 500);
  params.push(limit);

  const rows = conn
    .prepare(`SELECT * FROM agent_events ${where} ORDER BY ts DESC LIMIT ?`)
    .all(...params) as Record<string, unknown>[];

  return rows.map((row) => ({
    eventId: String(row.event_id),
    ts: String(row.ts),
    workspaceId: String(row.workspace_id),
    source: String(row.source) as AgentEvent["source"],
    surface: String(row.surface) as AgentEvent["surface"],
    agentFamily: String(row.agent_family),
    harness: row.harness ? String(row.harness) : null,
    model: row.model ? String(row.model) : null,
    idMethod: String(row.id_method) as IdMethod,
    confidence: Number(row.confidence),
    accountId: row.account_id ? String(row.account_id) : null,
    taskId: row.task_id ? String(row.task_id) : null,
    step: row.step ? String(row.step) : null,
    endpointOrTool: String(row.endpoint_or_tool),
    method: String(row.method),
    statusCode: String(row.status_code),
    errorCode: row.error_code ? String(row.error_code) : null,
    latencyMs: Number(row.latency_ms),
    tokensUsed: Number(row.tokens_used),
    revenueCents: Number(row.revenue_cents),
    metadata: safeParseJson(String(row.metadata_json ?? "{}")),
  }));
}

export function listAccounts(workspaceId?: string): AccountRecord[] {
  const conn = db();
  const rows = (
    workspaceId
      ? conn.prepare("SELECT * FROM accounts WHERE workspace_id = ? ORDER BY last_seen_at DESC LIMIT 200").all(workspaceId)
      : conn.prepare("SELECT * FROM accounts ORDER BY last_seen_at DESC LIMIT 200").all()
  ) as Record<string, unknown>[];

  return rows.map((row) => ({
    accountId: String(row.account_id),
    workspaceId: String(row.workspace_id),
    name: String(row.name),
    originAgent: String(row.origin_agent),
    originMethod: String(row.origin_method) as IdMethod,
    originConfidence: Number(row.origin_confidence),
    agentOriginated: Number(row.agent_originated) === 1,
    createdAt: String(row.created_at),
    stage: String(row.stage) as AccountRecord["stage"],
    mrrCents: Number(row.mrr_cents),
    lastError: row.last_error ? String(row.last_error) : null,
    lastSeenAt: String(row.last_seen_at),
  }));
}

// ─── Reports CRUD ────────────────────────────────────────────────────────────────────────

export function saveReport(report: AgentReportRecord): AgentReportRecord {
  const conn = db();
  conn
    .prepare(
      `INSERT INTO public_reports (
        id, target_url, product_name, category, target_kind, status, created_at, completed_at, payload_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        status = excluded.status,
        completed_at = excluded.completed_at,
        payload_json = excluded.payload_json`,
    )
    .run(
      report.id,
      report.targetUrl,
      report.productName,
      report.category,
      report.targetKind,
      report.status,
      report.createdAt,
      report.completedAt,
      JSON.stringify(report),
    );
  return report;
}

export function getReport(id: string): AgentReportRecord | null {
  const conn = db();
  const row = conn.prepare("SELECT payload_json FROM public_reports WHERE id = ?").get(id) as
    | { payload_json: string }
    | undefined;
  if (!row) return null;
  return JSON.parse(row.payload_json) as AgentReportRecord;
}

export function listReports(limit = 30): AgentReportRecord[] {
  const conn = db();
  const rows = conn
    .prepare("SELECT payload_json FROM public_reports ORDER BY created_at DESC LIMIT ?")
    .all(limit) as { payload_json: string }[];
  return rows.map((r) => JSON.parse(r.payload_json) as AgentReportRecord);
}

// ─── Postbox Live Sandbox State ──────────────────────────────────────────────────────────

export function getPostboxPatches(): PostboxPatchState[] {
  const conn = db();
  const rows = conn
    .prepare("SELECT patch_id, title, file_path, description, enabled, updated_at FROM sandbox_patches ORDER BY patch_id ASC")
    .all() as Record<string, unknown>[];

  return rows.map((row) => ({
    patchId: String(row.patch_id) as PostboxPatchId,
    title: String(row.title),
    filePath: String(row.file_path),
    description: String(row.description),
    enabled: Number(row.enabled) === 1,
    updatedAt: String(row.updated_at),
  }));
}

export function setPostboxPatch(patchId: PostboxPatchId, enabled: boolean): PostboxPatchState[] {
  const conn = db();
  conn
    .prepare("UPDATE sandbox_patches SET enabled = ?, updated_at = ? WHERE patch_id = ?")
    .run(enabled ? 1 : 0, new Date().toISOString(), patchId);
  const patches = getPostboxPatches();
  getEventBus().emit({ kind: "patch_updated", patches });
  return patches;
}

export function isPostboxPatchEnabled(patchId: PostboxPatchId): boolean {
  const conn = db();
  const row = conn.prepare("SELECT enabled FROM sandbox_patches WHERE patch_id = ?").get(patchId) as
    | { enabled: number }
    | undefined;
  return row ? Number(row.enabled) === 1 : false;
}

export function createSandboxApiKey(accountId: string, scopes: string[]): string {
  const conn = db();
  const key = `pb_live_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
  conn
    .prepare("INSERT INTO sandbox_api_keys (api_key, account_id, scopes_json, created_at) VALUES (?, ?, ?, ?)")
    .run(key, accountId, JSON.stringify(scopes), new Date().toISOString());
  return key;
}

export function lookupSandboxApiKey(apiKey: string): { accountId: string; scopes: string[] } | null {
  const conn = db();
  const row = conn.prepare("SELECT account_id, scopes_json FROM sandbox_api_keys WHERE api_key = ?").get(apiKey) as
    | { account_id: string; scopes_json: string }
    | undefined;
  if (!row) return null;
  return {
    accountId: row.account_id,
    scopes: JSON.parse(row.scopes_json) as string[],
  };
}

// ─── Stitched Journeys & Aggregated Live Metrics ─────────────────────────────────────────

export type StoredJourney = {
  accountId: string;
  workspaceId: string;
  agentFamily: string;
  intent: string;
  outcome: string;
  blockerCluster: string | null;
  recommendedAction: string;
  eventCount: number;
  errorCount: number;
  modelUsed: string;
  classifiedAt: string;
};

export function saveJourney(journey: StoredJourney): StoredJourney {
  const conn = db();
  conn
    .prepare(
      `INSERT INTO journeys (
        account_id, workspace_id, agent_family, intent, outcome, blocker_cluster,
        recommended_action, event_count, error_count, model_used, classified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(account_id) DO UPDATE SET
        intent = excluded.intent,
        outcome = excluded.outcome,
        blocker_cluster = excluded.blocker_cluster,
        recommended_action = excluded.recommended_action,
        event_count = excluded.event_count,
        error_count = excluded.error_count,
        model_used = excluded.model_used,
        classified_at = excluded.classified_at`,
    )
    .run(
      journey.accountId,
      journey.workspaceId,
      journey.agentFamily,
      journey.intent,
      journey.outcome,
      journey.blockerCluster,
      journey.recommendedAction,
      journey.eventCount,
      journey.errorCount,
      journey.modelUsed,
      journey.classifiedAt,
    );
  return journey;
}

export function listJourneys(workspaceId?: string): StoredJourney[] {
  const conn = db();
  const rows = (
    workspaceId
      ? conn.prepare("SELECT * FROM journeys WHERE workspace_id = ? ORDER BY classified_at DESC LIMIT 100").all(workspaceId)
      : conn.prepare("SELECT * FROM journeys ORDER BY classified_at DESC LIMIT 100").all()
  ) as Record<string, unknown>[];

  return rows.map((row) => ({
    accountId: String(row.account_id),
    workspaceId: String(row.workspace_id),
    agentFamily: String(row.agent_family),
    intent: String(row.intent),
    outcome: String(row.outcome),
    blockerCluster: row.blocker_cluster ? String(row.blocker_cluster) : null,
    recommendedAction: String(row.recommended_action),
    eventCount: Number(row.event_count),
    errorCount: Number(row.error_count),
    modelUsed: String(row.model_used),
    classifiedAt: String(row.classified_at),
  }));
}

export function listEventsForAccount(accountId: string): AgentEvent[] {
  const conn = db();
  const rows = conn
    .prepare("SELECT * FROM agent_events WHERE account_id = ? ORDER BY ts ASC LIMIT 200")
    .all(accountId) as Record<string, unknown>[];

  return rows.map((row) => ({
    eventId: String(row.event_id),
    ts: String(row.ts),
    workspaceId: String(row.workspace_id),
    source: String(row.source) as AgentEvent["source"],
    surface: String(row.surface) as AgentEvent["surface"],
    agentFamily: String(row.agent_family),
    harness: row.harness ? String(row.harness) : null,
    model: row.model ? String(row.model) : null,
    idMethod: String(row.id_method) as IdMethod,
    confidence: Number(row.confidence),
    accountId: row.account_id ? String(row.account_id) : null,
    taskId: row.task_id ? String(row.task_id) : null,
    step: row.step ? String(row.step) : null,
    endpointOrTool: String(row.endpoint_or_tool),
    method: String(row.method),
    statusCode: String(row.status_code),
    errorCode: row.error_code ? String(row.error_code) : null,
    latencyMs: Number(row.latency_ms),
    tokensUsed: Number(row.tokens_used),
    revenueCents: Number(row.revenue_cents),
    metadata: safeParseJson(String(row.metadata_json ?? "{}")),
  }));
}

export function getWorkspaceMetrics(workspaceId: string) {
  const events = listEvents({ workspaceId, limit: 500 });
  const accounts = listAccounts(workspaceId);
  const agentAccounts = accounts.filter((a) => a.agentOriginated);

  const stageRank = { docs: 0, signup: 1, api_key: 2, working: 3, paid: 4 } as const;
  const countAtLeast = (minStage: keyof typeof stageRank) =>
    agentAccounts.filter((a) => stageRank[a.stage] >= stageRank[minStage]).length;

  const docsEvents = events.filter((e) => e.surface === "docs").length;
  const signups = countAtLeast("signup");
  const apiKeys = countAtLeast("api_key");
  const working = countAtLeast("working");
  const paid = countAtLeast("paid");
  const agentMrrCents = agentAccounts.reduce((sum, a) => sum + a.mrrCents, 0);

  const errorMap = new Map<string, number>();
  for (const e of events) {
    if (/^[45]\d\d$/.test(e.statusCode) || e.statusCode === "error") {
      const key = e.errorCode || `${e.statusCode} ${e.endpointOrTool}`;
      errorMap.set(key, (errorMap.get(key) ?? 0) + 1);
    }
  }
  const topErrors = [...errorMap.entries()]
    .map(([code, count]) => ({ code, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const byAgentMap = new Map<string, { events: number; accounts: number; working: number; paid: number; mrrCents: number }>();
  for (const e of events) {
    const cur = byAgentMap.get(e.agentFamily) ?? { events: 0, accounts: 0, working: 0, paid: 0, mrrCents: 0 };
    cur.events += 1;
    byAgentMap.set(e.agentFamily, cur);
  }
  for (const a of agentAccounts) {
    const cur = byAgentMap.get(a.originAgent) ?? { events: 0, accounts: 0, working: 0, paid: 0, mrrCents: 0 };
    cur.accounts += 1;
    if (stageRank[a.stage] >= stageRank.working) cur.working += 1;
    if (stageRank[a.stage] >= stageRank.paid) cur.paid += 1;
    cur.mrrCents += a.mrrCents;
    byAgentMap.set(a.originAgent, cur);
  }

  return {
    workspaceId,
    totalEvents: events.length,
    agentEvents: events.filter((e) => e.agentFamily !== "human").length,
    totalAccounts: accounts.length,
    agentAccounts: agentAccounts.length,
    activationRatePct: apiKeys > 0 ? Math.round((working / apiKeys) * 1000) / 10 : 0,
    agentMrrCents,
    funnel: {
      docsReads: docsEvents,
      signups,
      apiKeys,
      working,
      paid,
    },
    topErrors,
    byAgent: [...byAgentMap.entries()].map(([agent, stats]) => ({ agent, ...stats })),
  };
}

function safeParseJson(raw: string): Record<string, unknown> {
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}
