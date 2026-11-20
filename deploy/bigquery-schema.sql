-- Google BigQuery wide event table matching Opusgen's unified Production + Synthetic Lab schema.
-- Run with: bq query --use_legacy_sql=false < deploy/bigquery-schema.sql

CREATE SCHEMA IF NOT EXISTS opusgen_analytics
OPTIONS (
  location = "US",
  description = "Opusgen unified AI agent telemetry and synthetic lab evaluation warehouse"
);

CREATE TABLE IF NOT EXISTS opusgen_analytics.agent_events (
  event_id          STRING NOT NULL,
  ts                TIMESTAMP NOT NULL,
  workspace_id      STRING NOT NULL,
  source            STRING NOT NULL, -- 'production' | 'synthetic'
  surface           STRING NOT NULL, -- 'docs' | 'api' | 'mcp' | 'cli' | 'signup' | 'billing'
  agent_family      STRING NOT NULL,
  harness           STRING,
  model             STRING,
  id_method         STRING NOT NULL,
  confidence        FLOAT64 NOT NULL,
  account_id        STRING,
  task_id           STRING,
  step              STRING,
  endpoint_or_tool  STRING NOT NULL,
  method            STRING NOT NULL,
  status_code       STRING NOT NULL,
  error_code        STRING,
  latency_ms        INT64,
  tokens_used       INT64,
  revenue_cents     INT64,
  metadata_json     STRING
)
PARTITION BY DATE(ts)
CLUSTER BY workspace_id, agent_family, surface;
