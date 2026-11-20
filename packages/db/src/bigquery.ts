import type { AgentEvent } from "@ledgerline/core";

export type BigQueryStatus = {
  configured: boolean;
  projectId: string | null;
  dataset: string;
  table: string;
  streamedCount: number;
  lastError: string | null;
};

let streamedCount = 0;
let lastError: string | null = null;

/**
 * Non-blocking Google BigQuery streaming insert adapter.
 * Uses Cloud Run's metadata server token automatically on GCP, or GCP_ACCESS_TOKEN locally.
 */
async function getAccessToken(): Promise<string | null> {
  if (process.env.GCP_ACCESS_TOKEN) return process.env.GCP_ACCESS_TOKEN;

  // On Google Cloud Run / GCE, fetch OAuth token from the internal metadata server.
  if (process.env.K_SERVICE || process.env.GOOGLE_CLOUD_PROJECT) {
    try {
      const res = await fetch(
        "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
        {
          headers: { "Metadata-Flavor": "Google" },
          signal: AbortSignal.timeout(1500),
        },
      );
      if (res.ok) {
        const json = (await res.json()) as { access_token?: string };
        return json.access_token ?? null;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function getBigQueryStatus(): BigQueryStatus {
  const projectId = process.env.GCP_PROJECT_ID ?? process.env.GOOGLE_CLOUD_PROJECT ?? null;
  return {
    configured: Boolean(projectId),
    projectId,
    dataset: process.env.BIGQUERY_DATASET ?? "opusgen_analytics",
    table: process.env.BIGQUERY_TABLE ?? "agent_events",
    streamedCount,
    lastError,
  };
}

export async function streamToBigQuery(events: readonly AgentEvent[]): Promise<void> {
  const status = getBigQueryStatus();
  if (!status.configured || !status.projectId || events.length === 0) return;

  const token = await getAccessToken();
  if (!token) return;

  const endpoint = `https://bigquery.googleapis.com/bigquery/v2/projects/${encodeURIComponent(status.projectId)}/datasets/${encodeURIComponent(status.dataset)}/tables/${encodeURIComponent(status.table)}/insertAll`;

  const rows = events.map((e) => ({
    insertId: e.eventId,
    json: {
      event_id: e.eventId,
      ts: e.ts,
      workspace_id: e.workspaceId,
      source: e.source,
      surface: e.surface,
      agent_family: e.agentFamily,
      harness: e.harness,
      model: e.model,
      id_method: e.idMethod,
      confidence: e.confidence,
      account_id: e.accountId,
      task_id: e.taskId,
      step: e.step,
      endpoint_or_tool: e.endpointOrTool,
      method: e.method,
      status_code: e.statusCode,
      error_code: e.errorCode,
      latency_ms: e.latencyMs,
      tokens_used: e.tokensUsed,
      revenue_cents: e.revenueCents,
      metadata_json: JSON.stringify(e.metadata),
    },
  }));

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ rows }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      lastError = `BigQuery insertAll HTTP ${res.status}`;
      return;
    }
    streamedCount += events.length;
    lastError = null;
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
  }
}
