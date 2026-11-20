"use client";

import { BrandMark } from "@ledgerline/ui/brand-mark";
import { Button } from "@ledgerline/ui/button";
import { cn } from "@ledgerline/ui/lib/cn";
import type { AgentEvent, AgentReportRecord, PostboxPatchId, PostboxPatchState } from "@ledgerline/core";
import { ArrowRight, Check, ExternalLink, FlaskConical, Play, Radio, ShieldAlert, Wrench } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type InitialData = {
  geminiConfigured: boolean;
  models: { agent: string; diagnosis: string };
  bigQuery: { configured: boolean; projectId: string | null; dataset: string; table: string; streamedCount: number };
  patches: PostboxPatchState[];
  reports: AgentReportRecord[];
  events: AgentEvent[];
};

const CATEGORIES = [
  "Email & messaging",
  "Auth",
  "Databases & backend",
  "Payments & billing",
  "Search & data APIs",
  "Observability",
];

const QUICK_URLS = [
  { label: "Resend docs", url: "https://resend.com/docs", name: "Resend", category: "Email & messaging" },
  { label: "Stripe docs", url: "https://docs.stripe.com", name: "Stripe", category: "Payments & billing" },
  { label: "Supabase docs", url: "https://supabase.com/docs", name: "Supabase", category: "Databases & backend" },
  { label: "Clerk docs", url: "https://clerk.com/docs", name: "Clerk", category: "Auth" },
];

export function LiveLabConsole({ initial }: { initial: InitialData }) {
  const router = useRouter();
  const [targetUrl, setTargetUrl] = useState("https://resend.com/docs");
  const [productName, setProductName] = useState("Resend");
  const [category, setCategory] = useState("Email & messaging");
  const [submitting, setSubmitting] = useState<"external" | "postbox" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [patches, setPatches] = useState<PostboxPatchState[]>(initial.patches);
  const [togglingPatch, setTogglingPatch] = useState<PostboxPatchId | null>(null);
  const [reports, setReports] = useState<AgentReportRecord[]>(initial.reports);
  const [events, setEvents] = useState<AgentEvent[]>(initial.events);
  const [streamConnected, setStreamConnected] = useState(false);

  // Live SSE subscription for real telemetry + patch updates
  useEffect(() => {
    const es = new EventSource("/api/v1/stream");
    es.addEventListener("connected", () => setStreamConnected(true));
    es.addEventListener("telemetry", (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as { event: AgentEvent };
        setEvents((prev) => [parsed.event, ...prev].slice(0, 20));
      } catch {
        // ignore malformed chunk
      }
    });
    es.addEventListener("patch_updated", (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as { patches: PostboxPatchState[] };
        setPatches(parsed.patches);
      } catch {
        // ignore
      }
    });
    es.onerror = () => setStreamConnected(false);
    return () => es.close();
  }, []);

  async function launchExternalAudit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting("external");
    try {
      const res = await fetch("/api/v1/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetKind: "external",
          targetUrl: targetUrl.trim(),
          productName: productName.trim() || undefined,
          category,
        }),
      });
      const data = (await res.json()) as { report?: AgentReportRecord; error?: string };
      if (!res.ok || !data.report) {
        setError(data.error ?? "Failed to launch audit.");
        return;
      }
      setReports((prev) => [data.report!, ...prev]);
      router.push(`/reports/${data.report.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error starting audit.");
    } finally {
      setSubmitting(null);
    }
  }

  async function launchPostboxAudit() {
    setError(null);
    setSubmitting("postbox");
    try {
      const res = await fetch("/api/v1/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetKind: "postbox-live",
          category: "Email & messaging",
        }),
      });
      const data = (await res.json()) as { report?: AgentReportRecord; error?: string };
      if (!res.ok || !data.report) {
        setError(data.error ?? "Failed to launch Postbox Live audit.");
        return;
      }
      setReports((prev) => [data.report!, ...prev]);
      router.push(`/reports/${data.report.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error starting audit.");
    } finally {
      setSubmitting(null);
    }
  }

  async function togglePatch(patchId: PostboxPatchId, enabled: boolean) {
    setTogglingPatch(patchId);
    try {
      const res = await fetch("/api/v1/sandbox/postbox/patches", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patchId, enabled }),
      });
      if (res.ok) {
        const data = (await res.json()) as { patches: PostboxPatchState[] };
        setPatches(data.patches);
      }
    } finally {
      setTogglingPatch(null);
    }
  }

  return (
    <div data-surface="paper" className="min-h-dvh bg-surface text-fg-body">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-page items-center justify-between gap-4 px-5 md:px-8 lg:px-10">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2.5 text-fg">
              <BrandMark />
              <span className="font-display text-[19px] font-semibold tracking-[-0.02em]">Opusgen</span>
            </Link>
            <span className="hidden h-4 w-px bg-hairline sm:block" />
            <span className="type-label hidden text-fg-muted sm:inline">Live Agent Lab · Google AI Engine</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="type-label hidden items-center gap-1.5 rounded-control border border-hairline bg-raised px-2.5 py-1 text-fg-secondary md:inline-flex">
              <Radio className={cn("size-3", streamConnected ? "text-fg" : "text-fg-muted")} />
              {streamConnected ? "SSE live" : "Connecting"}
            </span>
            <Button asChild variant="secondary" size="sm" className="hidden sm:inline-flex">
              <Link href="/workspace">Live workspace</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/demo">Demo</Link>
            </Button>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-page px-5 py-10 md:px-8 md:py-14 lg:px-10">
        {/* Heading + Engine Status */}
        <div className="grid gap-6 border-b border-hairline pb-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="type-label text-fg-muted">Real backend · zero mock trials</p>
            <h1 className="type-h2 mt-2 text-fg">Run real AI agents against any product.</h1>
          </div>
          <div className="lg:col-span-5">
            <p className="type-body text-fg-secondary">
              Probe any live docs URL for <code className="font-mono text-[0.9em]">/llms.txt</code> and Markdown support,
              run multi-trial Gemini tool-calling agents, and prove each fix with Wilson 95% confidence intervals.
            </p>
          </div>
        </div>

        {/* Missing Gemini API Key Banner */}
        {!initial.geminiConfigured ? (
          <div
            role="alert"
            className="mt-6 flex flex-col gap-2 rounded-card border border-mark bg-raised p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 size-5 shrink-0 text-accent" />
              <div>
                <p className="font-medium text-fg">GEMINI_API_KEY is not set in apps/web/.env.local</p>
                <p className="type-body mt-0.5 text-sm text-fg-secondary">
                  Add <code className="font-mono text-fg">GEMINI_API_KEY=...</code> (from Google AI Studio) to{" "}
                  <code className="font-mono text-fg">apps/web/.env.local</code> and restart <code className="font-mono">next dev</code>{" "}
                  to execute real {initial.models.agent} + {initial.models.diagnosis} lab runs.
                </p>
              </div>
            </div>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="type-label inline-flex shrink-0 items-center gap-1.5 rounded-control border border-hairline-strong px-3 py-2 text-fg hover:border-fg"
            >
              Get API key <ExternalLink className="size-3.5" />
            </a>
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-card border border-hairline bg-raised px-4 py-2.5">
            <span className="type-label inline-flex items-center gap-1.5 text-fg">
              <Check className="size-3.5" /> Gemini API ready
            </span>
            <span className="h-3.5 w-px bg-hairline" />
            <span className="type-label text-fg-muted">Lab agent: {initial.models.agent}</span>
            <span className="h-3.5 w-px bg-hairline" />
            <span className="type-label text-fg-muted">Diagnosis: {initial.models.diagnosis}</span>
            <span className="h-3.5 w-px bg-hairline" />
            <span className="type-label text-fg-muted">
              BigQuery: {initial.bigQuery.configured ? `${initial.bigQuery.projectId}.${initial.bigQuery.dataset}` : "local SQLite (GCP ready)"}
            </span>
          </div>
        )}

        {error ? (
          <div role="alert" className="mt-4 rounded-control border border-mark bg-raised px-4 py-3 text-sm text-accent">
            {error}
          </div>
        ) : null}

        {/* Two Real Audit Modes */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Card 1: Any Public Developer Docs URL */}
          <section className="flex min-w-0 flex-col justify-between rounded-panel border border-hairline bg-raised p-5 sm:p-6 lg:col-span-7">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="type-label text-fg-muted">Mode 1 · External URL audit</span>
                <span className="type-label rounded-control border border-hairline px-2 py-0.5 text-fg-secondary">
                  No integration required
                </span>
              </div>
              <h2 className="type-h3 mt-2 text-fg">Live Agent Report for any developer product</h2>
              <p className="type-body mt-2 text-sm text-fg-secondary">
                Fetches live <code className="font-mono">/llms.txt</code> and Markdown headers, runs 3 unbranded propensity
                trials and 3 live docs efficacy trials with Gemini, then generates concrete unified diffs.
              </p>

              {/* Quick Presets */}
              <div className="mt-4 flex flex-wrap gap-2">
                {QUICK_URLS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => {
                      setTargetUrl(preset.url);
                      setProductName(preset.name);
                      setCategory(preset.category);
                    }}
                    className={cn(
                      "type-label rounded-control border px-2.5 py-1 transition-colors",
                      targetUrl === preset.url
                        ? "border-fg bg-ink text-paper"
                        : "border-hairline bg-surface text-fg-secondary hover:border-hairline-strong hover:text-fg",
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <form onSubmit={launchExternalAudit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="audit-url" className="type-label block text-fg-secondary">
                    Public docs or API URL
                  </label>
                  <input
                    id="audit-url"
                    type="url"
                    required
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="https://docs.example.com"
                    className="mt-1.5 h-10 w-full rounded-control border border-hairline-strong bg-surface px-3 font-mono text-sm text-fg outline-none focus:border-fg"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="audit-product" className="type-label block text-fg-secondary">
                      Product name
                    </label>
                    <input
                      id="audit-product"
                      type="text"
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      placeholder="Resend"
                      className="mt-1.5 h-10 w-full rounded-control border border-hairline-strong bg-surface px-3 text-sm text-fg outline-none focus:border-fg"
                    />
                  </div>
                  <div>
                    <label htmlFor="audit-category" className="type-label block text-fg-secondary">
                      Category
                    </label>
                    <select
                      id="audit-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-control border border-hairline-strong bg-surface px-3 text-sm text-fg outline-none focus:border-fg"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2">
                  <Button type="submit" disabled={submitting !== null} className="w-full sm:w-auto">
                    <Play className="size-4" />
                    {submitting === "external" ? "Launching Gemini Lab..." : "Run live Agent Report"}
                  </Button>
                </div>
              </form>
            </div>
          </section>

          {/* Card 2: Postbox Live Closed-Loop Sandbox */}
          <section
            data-surface="ink"
            className="flex min-w-0 flex-col justify-between rounded-panel border border-hairline bg-surface p-5 text-fg sm:p-6 lg:col-span-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="type-label text-fg-muted">Mode 2 · Closed-loop sandbox</span>
                <span className="type-label text-accent">Real HTTP + MCP API</span>
              </div>
              <h2 className="type-h3 mt-2 text-fg">Postbox Live verification loop</h2>
              <p className="type-body mt-2 text-sm text-fg-secondary">
                A live miniature Email API + Docs + MCP server hosted on this backend with real toggleable bugs. Run Gemini
                agents against it, watch real <code className="font-mono">403</code> failures hit the stream, toggle the
                generated fix, and verify the lift live.
              </p>

              {/* Toggleable Real Server Patches */}
              <div className="mt-5 space-y-2.5">
                <p className="type-label text-fg-muted">Live target server state</p>
                {patches.map((patch) => (
                  <div
                    key={patch.patchId}
                    className="flex items-start justify-between gap-3 rounded-control border border-hairline bg-raised px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-fg">{patch.filePath}</p>
                      <p className="mt-0.5 text-xs text-fg-secondary">{patch.title}</p>
                    </div>
                    <button
                      type="button"
                      disabled={togglingPatch === patch.patchId}
                      onClick={() => togglePatch(patch.patchId, !patch.enabled)}
                      className={cn(
                        "type-label shrink-0 rounded-control border px-2.5 py-1 transition-colors",
                        patch.enabled
                          ? "border-paper bg-paper text-ink"
                          : "border-hairline-strong bg-surface text-accent hover:border-paper",
                      )}
                    >
                      {patch.enabled ? "Patched" : "Bug active"}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                disabled={submitting !== null}
                onClick={launchPostboxAudit}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-control bg-paper px-4 text-sm font-medium text-ink transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <FlaskConical className="size-4" />
                {submitting === "postbox" ? "Running Gemini agents on Postbox..." : "Run live lab on Postbox Live"}
              </button>
            </div>
          </section>
        </div>

        {/* Live Real Telemetry Stream */}
        <section className="mt-10 rounded-panel border border-hairline bg-raised">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Wrench className="size-4 text-fg-muted" />
              <h2 className="font-display text-base font-semibold text-fg">Live ingested telemetry (SQLite + SSE)</h2>
            </div>
            <span className="type-label text-fg-muted">
              {events.length} recent events · PII redacted at ingest
            </span>
          </div>

          {events.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="type-body text-sm text-fg-secondary">
                No live requests recorded yet. Run Postbox Live above or hit{" "}
                <code className="font-mono text-fg">GET /api/sandbox/postbox/llms.txt</code> to watch real agent
                identification stream in.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-hairline text-fg-muted">
                    <th className="type-label px-4 py-2.5">Time</th>
                    <th className="type-label px-4 py-2.5">Agent</th>
                    <th className="type-label px-4 py-2.5">Method (Conf)</th>
                    <th className="type-label px-4 py-2.5">Surface</th>
                    <th className="type-label px-4 py-2.5">Endpoint / Tool</th>
                    <th className="type-label px-4 py-2.5">Account</th>
                    <th className="type-label px-4 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {events.slice(0, 12).map((ev) => {
                    const isErr = /^[45]\d\d$/.test(ev.statusCode) || ev.statusCode === "error";
                    return (
                      <tr key={ev.eventId} className="type-data hover:bg-surface/60">
                        <td className="px-4 py-2 text-fg-muted">{ev.ts.slice(11, 19)}</td>
                        <td className="px-4 py-2 text-fg">{ev.agentFamily}</td>
                        <td className="px-4 py-2 text-fg-secondary">
                          {ev.idMethod} ({ev.confidence.toFixed(2)})
                        </td>
                        <td className="px-4 py-2 text-fg-secondary">{ev.surface}</td>
                        <td className="px-4 py-2 text-fg">{ev.endpointOrTool}</td>
                        <td className="px-4 py-2 text-fg-muted">{ev.accountId ?? "—"}</td>
                        <td className={cn("px-4 py-2 text-right font-medium", isErr ? "text-accent" : "text-fg")}>
                          {ev.statusCode}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Saved Agent Reports */}
        <section className="mt-10">
          <div className="flex items-center justify-between gap-2 pb-4">
            <h2 className="type-h3 text-fg">Saved Agent Reports</h2>
            <span className="type-label text-fg-muted">{reports.length} persisted in database</span>
          </div>

          {reports.length === 0 ? (
            <div className="rounded-panel border border-hairline bg-raised px-6 py-10 text-center">
              <p className="type-body text-sm text-fg-secondary">
                No reports yet. Launch an external URL audit or a Postbox Live lab run above to generate your first real
                report.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-panel border border-hairline bg-raised">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-hairline text-fg-muted">
                    <th className="type-label px-4 py-2.5">Product</th>
                    <th className="type-label px-4 py-2.5">Mode</th>
                    <th className="type-label px-4 py-2.5">Status</th>
                    <th className="type-label px-4 py-2.5">Efficacy (95% CI)</th>
                    <th className="type-label px-4 py-2.5">Pick rate</th>
                    <th className="type-label px-4 py-2.5">Created</th>
                    <th className="type-label px-4 py-2.5 text-right">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {reports.map((rep) => (
                    <tr key={rep.id} className="hover:bg-surface/60">
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-fg">{rep.productName}</p>
                        <p className="type-label truncate text-fg-muted">{rep.targetUrl}</p>
                      </td>
                      <td className="type-data px-4 py-3 text-fg-secondary">{rep.targetKind}</td>
                      <td className="type-data px-4 py-3">
                        <span
                          className={cn(
                            "rounded-control border px-2 py-0.5 text-xs",
                            rep.status === "failed"
                              ? "border-mark text-accent"
                              : rep.status === "completed"
                                ? "border-hairline text-fg"
                                : "border-hairline-strong text-fg-secondary",
                          )}
                        >
                          {rep.status}
                        </span>
                      </td>
                      <td className="type-data px-4 py-3 text-fg">
                        {rep.efficacy ? `${rep.efficacy.rate}% [${rep.efficacy.low}–${rep.efficacy.high}%]` : "—"}
                      </td>
                      <td className="type-data px-4 py-3 text-fg-secondary">
                        {rep.propensity ? `${rep.propensity.rate}%` : "—"}
                      </td>
                      <td className="type-data px-4 py-3 text-fg-muted">{rep.createdAt.slice(0, 16).replace("T", " ")}</td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/reports/${rep.id}`}
                          className="type-label inline-flex items-center gap-1 text-fg hover:underline"
                        >
                          Open <ArrowRight className="size-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
