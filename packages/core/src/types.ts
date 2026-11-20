import { z } from "zod";

export const SURFACES = ["docs", "api", "mcp", "cli", "signup", "billing", "dashboard"] as const;
export type Surface = (typeof SURFACES)[number];

export const EVENT_SOURCES = ["production", "synthetic"] as const;
export type EventSource = (typeof EVENT_SOURCES)[number];

export const ID_METHODS = [
  "signature",
  "mcp.clientInfo",
  "user-agent+sdk",
  "env-tag",
  "user-agent",
  "behavioral",
  "human",
] as const;
export type IdMethod = (typeof ID_METHODS)[number];

export const POSTBOX_PATCH_IDS = [
  "fix-214-403-scope",
  "fix-215-quickstart-sdk",
  "fix-216-mcp-schema",
] as const;
export type PostboxPatchId = (typeof POSTBOX_PATCH_IDS)[number];

export const AgentEventInputSchema = z.object({
  eventId: z.string().min(1).optional(),
  ts: z.string().datetime().optional(),
  workspaceId: z.string().min(1).default("postbox-live"),
  source: z.enum(EVENT_SOURCES).default("production"),
  surface: z.enum(SURFACES),
  agentFamily: z.string().min(1),
  harness: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  idMethod: z.enum(ID_METHODS).default("user-agent"),
  confidence: z.number().min(0).max(1),
  accountId: z.string().nullable().optional(),
  taskId: z.string().nullable().optional(),
  step: z.string().nullable().optional(),
  endpointOrTool: z.string().min(1),
  method: z.string().default("GET"),
  statusCode: z.string().min(1),
  errorCode: z.string().nullable().optional(),
  latencyMs: z.number().int().nonnegative().default(0),
  tokensUsed: z.number().int().nonnegative().default(0),
  revenueCents: z.number().int().nonnegative().default(0),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type AgentEventInput = z.infer<typeof AgentEventInputSchema>;

export type AgentEvent = {
  eventId: string;
  ts: string;
  workspaceId: string;
  source: EventSource;
  surface: Surface;
  agentFamily: string;
  harness: string | null;
  model: string | null;
  idMethod: IdMethod;
  confidence: number;
  accountId: string | null;
  taskId: string | null;
  step: string | null;
  endpointOrTool: string;
  method: string;
  statusCode: string;
  errorCode: string | null;
  latencyMs: number;
  tokensUsed: number;
  revenueCents: number;
  metadata: Record<string, unknown>;
};

export type AccountRecord = {
  accountId: string;
  workspaceId: string;
  name: string;
  originAgent: string;
  originMethod: IdMethod;
  originConfidence: number;
  agentOriginated: boolean;
  createdAt: string;
  stage: "docs" | "signup" | "api_key" | "working" | "paid";
  mrrCents: number;
  lastError: string | null;
  lastSeenAt: string;
};

export type SurfaceProbeCheck = {
  url: string;
  label: string;
  status: number | null;
  contentType: string | null;
  bytes: number;
  estimatedTokens: number;
  ok: boolean;
  latencyMs: number;
  note: string;
};

export type SurfaceProbeResult = {
  targetUrl: string;
  origin: string;
  probedAt: string;
  hasLlmsTxt: boolean;
  hasLlmsFullTxt: boolean;
  supportsMarkdownNegotiation: boolean;
  hasOpenApiSpec: boolean;
  htmlTokens: number;
  markdownTokens: number | null;
  tokenInflationRatio: number | null;
  deadEndCount: number;
  checks: SurfaceProbeCheck[];
  docsExcerpt: string;
  llmsTxtExcerpt: string | null;
};

export type LabToolCall = {
  step: number;
  tool: string;
  args: Record<string, unknown>;
  status: string;
  latencyMs: number;
  outputPreview: string;
  isError: boolean;
};

export type LabTrialResult = {
  trialId: string;
  taskId: string;
  taskTitle: string;
  mode: "propensity" | "efficacy";
  model: string;
  harness: string;
  trialIndex: number;
  passed: boolean;
  pickedTarget: boolean | null;
  chosenVendor: string | null;
  turns: number;
  tokensUsed: number;
  durationMs: number;
  errorCount: number;
  failureReason: string | null;
  failureCode: string | null;
  offendingArtifact: string | null;
  toolCalls: LabToolCall[];
  agentSummary: string;
};

export type ConfidenceInterval = {
  rate: number; // 0..100
  low: number;  // 0..100
  high: number; // 0..100
  successes: number;
  trials: number;
};

export type DiagnosedCluster = {
  id: string;
  title: string;
  pct: number;
  count: number;
  artifact: string;
  severity: "critical" | "high" | "medium";
  rootCause: string;
  recommendedFix: string;
};

export type GeneratedFix = {
  id: string;
  title: string;
  filePath: string;
  patchId?: PostboxPatchId;
  rationale: string;
  expectedLiftPts: number;
  diff: string;
  beforeSnippet: string;
  afterSnippet: string;
};

export type PropensityBreakdown = {
  vendor: string;
  picks: number;
  sharePct: number;
  isTarget: boolean;
};

export type AgentReportStatus = "queued" | "probing" | "running_lab" | "diagnosing" | "completed" | "failed";

export type AgentReportRecord = {
  id: string;
  targetUrl: string;
  productName: string;
  category: string;
  targetKind: "external" | "postbox-live";
  status: AgentReportStatus;
  createdAt: string;
  completedAt: string | null;
  modelsUsed: string[];
  activePatches: PostboxPatchId[];
  probe: SurfaceProbeResult | null;
  efficacy: ConfidenceInterval | null;
  propensity: ConfidenceInterval | null;
  propensityBreakdown: PropensityBreakdown[];
  medianTurns: number | null;
  medianTokens: number | null;
  medianDurationMs: number | null;
  wastedRequestsPerTask: number | null;
  trials: LabTrialResult[];
  clusters: DiagnosedCluster[];
  fixes: GeneratedFix[];
  executiveSummary: string | null;
  errorMessage: string | null;
  baselineReportId: string | null;
};

export type PostboxPatchState = {
  patchId: PostboxPatchId;
  title: string;
  filePath: string;
  description: string;
  enabled: boolean;
  updatedAt: string;
};

export type StreamEventPayload =
  | { kind: "telemetry"; event: AgentEvent }
  | { kind: "report_progress"; reportId: string; status: AgentReportStatus; message: string; trial?: LabTrialResult }
  | { kind: "patch_updated"; patches: PostboxPatchState[] };
