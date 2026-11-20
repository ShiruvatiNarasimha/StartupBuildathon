# Opusgen (Ledgerline) — Analytics for Software Whose Users Are AI Agents

> **Startup Buildathon India 2026** (Google DeepMind | Google Cloud)
>
> *Every platform shift created its measurement company. Web analytics measured the web. Attribution measured mobile. Opusgen is the system of record for AI-agent users and agent-sourced revenue.*

---

## The Problem

In 2026, coding and tool-using AI agents became the majority users of developer software (66% of traffic on Mintlify-hosted docs; 70% of new Supabase databases). Traditional click-based analytics (Amplitude, PostHog, Mixpanel) cannot see them: agents read docs as Markdown/text, call APIs or MCP tools, hit an opaque error (such as `403 Forbidden`), silently switch to a competitor, and leave the dashboard showing a single "healthy" signup.

## Our Two-Engine Solution ("Flight Recorder + Wind Tunnel")

1. **Engine 1 — Production Telemetry Pipeline (`@ledgerline/sdk` + `@ledgerline/core` + `@ledgerline/db`)**
   - Captures agent traffic across **Docs, API, MCP servers, Signup, and Billing** with ingest-time **PII/secret redaction**.
   - **4-Tier Agent Identification** (`Signature-Agent` Web Bot Auth → `mcp.clientInfo` → SDK/shell env tags → behavioral Markdown heuristics) with calibrated confidence scores.
   - **First-Touch Account Attribution**: Labels an account `agent-originated` at signup and carries that attribution through **Stripe/billing webhooks** to report **Agent-Sourced MRR**.
   - **Customer Zero**: `apps/web/proxy.ts` self-instruments our own site (`/llms.txt`, `/index.md`, `Accept: text/markdown`) and streams real agent hits into our live workspace (`opusgen-self`).

2. **Engine 2 — Synthetic Agent Lab & Verified Fix Loop (`@ledgerline/lab` powered by Google AI)**
   - **Live Surface Prober**: Audits *any* public developer docs URL for `/llms.txt`, `/llms-full.txt`, `Accept: text/markdown` negotiation, `/openapi.json`, 404 dead-ends, and HTML-to-Markdown token bloat.
   - **Autonomous Multi-Trial Tool-Calling Agent Runner (`@google/genai`)**: Runs multi-turn Gemini agents (`gemini-3-flash-preview` with cascading fallback) using real function calling (`fetch_docs`, `http_request`, `mcp_call`, `submit_integration`) across **Propensity (Pick Rate)** and **Efficacy (Task Success)** tasks, reporting **Wilson 95% confidence intervals** and two-proportion z-test lift significance.
   - **Root-Cause Diagnosis & Fix Synthesis**: Clusters real failure traces, generates concrete unified diffs, exports **Markdown reports** and ready-to-drop **Google Agent Skills (`SKILL.md`)**, and verifies fixes live against an instrumented target API (**Postbox Live**).
   - **Journey Intent & Outcome Classifier**: Classifies stitched production account timelines using `gemini-flash-lite-latest` / `gemma-4-31b-it` structured JSON outputs.

---

## Architecture

```
External Docs URLs / Postbox Live (HTTP + MCP) / Customer Zero (proxy.ts)
        │                                             │
        ▼                                             ▼
Engine 1: Production Capture (@ledgerline/sdk)   Engine 2: Synthetic Lab (@ledgerline/lab)
  • 4-Tier Agent ID + Confidence Score             • Real HTTP Surface Prober
  • PII & Secret Redaction at Ingest               • Multi-Turn Gemini Tool-Calling Agents
  • First-Touch Account -> Stripe MRR              • Wilson 95% CI + Two-Proportion Z-Test
        │                                             │
        └──────────────────┬──────────────────────────┘
                           ▼
        Unified Wide Event Store (@ledgerline/db)
          • SQLite WAL (local / zero-config) + SSE Event Bus (/api/v1/stream)
          • Google BigQuery Streaming Sink (opusgen_analytics.agent_events)
                           │
                           ▼
        Diagnosis & Fix Layer (Gemini + Gemma Structured Outputs)
          • Failure Clustering + Unified Diffs + Export SKILL.md & Markdown
          • Live Closed-Loop Verification (0% -> 100%, z=2.83)
```

---

## Monorepo Structure

| Package / App | Purpose |
| --- | --- |
| `apps/web` | Next.js 16.4 (React 19, Tailwind v4) marketing site, Agent View (`/index.md`, `/llms.txt`), Live Agent Lab (`/report`, `/reports/[id]`), Live Workspace (`/workspace`), Interactive Demo (`/demo`), and API routes (`/api/v1/*`, `/api/sandbox/postbox/*`). |
| `packages/core` | Domain schemas (Zod), 4-tier Agent Identification engine, PII redactor, Wilson 95% CI & lift significance statistics. |
| `packages/db` | Persistent `node:sqlite` unified wide event ledger, account attribution, SSE pub-sub bus, and Google BigQuery `insertAll` streaming adapter. |
| `packages/lab` | Google AI (`@google/genai`) Surface Prober, multi-turn tool-calling agent runner, Gemini diagnosis & unified diff generator, and Gemma/Flash-Lite journey classifier. |
| `packages/sdk` | Installable telemetry SDK (`createOpusgenClient`, `trackRequest`, `wrapMcpTool`, `detectAgentEnv`). |
| `packages/tokens` & `packages/ui` | Swiss-ledger design system tokens and WCAG 2.2 AA accessible primitives. |
| `deploy/` | Google Cloud Run `Dockerfile`, `bigquery-schema.sql`, and `cloudrun-deploy.sh`. |

---

## Local Quickstart

**Prerequisites:** Node.js `>= 24` and `pnpm@12.10.1`.

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Configure your Gemini API key:
   ```bash
   cp apps/web/.env.example apps/web/.env.local
   # Set GEMINI_API_KEY=<your key from https://aistudio.google.com/apikey>
   ```
3. Run the development server:
   ```bash
   pnpm --filter @ledgerline/web dev
   ```
4. Open the live surfaces:
   - **Live Gemini Agent Lab & Real Reports:** `http://localhost:3000/report`
   - **Live Production Telemetry & Revenue Attribution:** `http://localhost:3000/workspace`
   - **Landing Page & Agent View (`Accept: text/markdown`):** `http://localhost:3000/`
   - **Interactive Full-Scale Product Walkthrough:** `http://localhost:3000/demo`

---

## Deploy to Google Cloud Run + BigQuery

### Option A: One-Command CLI Deploy
```bash
export GCP_PROJECT_ID="your-gcp-project-id"
export GEMINI_API_KEY="your-gemini-api-key"
bash deploy/cloudrun-deploy.sh
```

### Option B: Google Cloud Console (Zero Local CLI Needed)
1. Push this repository to GitHub.
2. Open **Google Cloud Run → Deploy container → Continuously deploy from a repository (Dockerfile)**.
3. Set environment variables: `GEMINI_API_KEY`, `GCP_PROJECT_ID`, `BIGQUERY_DATASET=opusgen_analytics`, `BIGQUERY_TABLE=agent_events`, and request timeout `300s` (for SSE streaming).
4. (Optional) Create the BigQuery wide table by running `deploy/bigquery-schema.sql` in BigQuery Studio.

---

## 3-Minute Live Demo Script

1. **Customer Zero (`0:00–0:30`):** Open `/workspace`, switch to `opusgen-self (Customer Zero)`, click **Trigger Customer Zero agent request** (or `curl -H "Accept: text/markdown"`), and watch `proxy.ts` identify and stream the request live over SSE.
2. **Closed-Loop Auto-Verify Fix (`0:30–1:45`):** Open `/report` → run **Postbox Live** (unpatched) → real Gemini tool-calling agents hit real `403 Forbidden` + MCP schema failures (`0% efficacy`) → inspect Gemini's diagnosed clusters & unified diffs → click **Apply all fixes & verify lift** → real agents re-run and jump live to **`100% efficacy` (`+100 pts, z = 2.83, Statistically significant`)**. Export the **Google Agent Skill (`SKILL.md`)** and **Markdown report**.
3. **Judge Live URL Challenge (`1:45–2:30`):** Ask any judge for a public developer docs URL → run **Live Agent Report** → watch live `/llms.txt` & Markdown probing, Gemini propensity + efficacy trials, and concrete generated diffs.
4. **Revenue Attribution (`2:30–3:00`):** In `/workspace`, classify an agent-originated account journey and click **+$90 MRR** (Stripe billing webhook) to show live **Agent-Sourced MRR** and BigQuery schema readiness.
