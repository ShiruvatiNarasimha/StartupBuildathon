"use client";

import { BrandMark } from "@ledgerline/ui/brand-mark";
import { Button } from "@ledgerline/ui/button";
import { cn } from "@ledgerline/ui/lib/cn";
import type { AccountRecord, AgentEvent, PostboxPatchState } from "@ledgerline/core";
import type { StoredJourney } from "@ledgerline/db";
import { ArrowRight, CreditCard, FlaskConical, Play, Radio, Sparkles } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type WorkspaceMetrics = {
  workspaceId: string;
  totalEvents: number;
  agentEvents: number;
  totalAccounts: number;
  agentAccounts: number;
  activationRatePct: number;
  agentMrrCents: number;
  funnel: { docsReads: number; signups: number; apiKeys: number; working: number; paid: number };
  topErrors: { code: string; count: number }[];
  byAgent: { agent: string; events: number; accounts: number; working: number; paid: number; mrrCents: number }[];
};

type WorkspacePayload = {
  metrics: WorkspaceMetrics;
  accounts: AccountRecord[];
  journeys: StoredJourney[];
  recentEvents: AgentEvent[];
  patches: PostboxPatchState[];
  bigQuery: { configured: boolean; projectId: string | null; dataset: string; table: string; streamedCount: number };
};

export function LiveWorkspace({ initial }: { initial: WorkspacePayload }) {
  const [workspaceId, setWorkspaceId] = useState<"postbox-live" | "opusgen-self">("postbox-live");
  const [data, setData] = useState<WorkspacePayload>(initial);
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async (ws: string) => {
    const res = await fetch(`/api/v1/workspaces/${encodeURIComponent(ws)}/metrics`, { cache: "no-store" });
    if (res.ok) {
      setData((await res.json()) as WorkspacePayload);
    }
  }, []);

  const selectWorkspace = (ws: "postbox-live" | "opusgen-self") => {
    setWorkspaceId(ws);
    void refresh(ws);
  };

  useEffect(() => {
    const es = new EventSource("/api/v1/stream");
    es.addEventListener("connected", () => setConnected(true));
    es.addEventListener("telemetry", () => {
      void refresh(workspaceId);
    });
    es.addEventListener("patch_updated", () => {
      void refresh(workspaceId);
    });
    es.onerror = () => setConnected(false);
    return () => es.close();
  }, [workspaceId, refresh]);

  async function fireLiveAgentSession() {
    setBusy("traffic");
    setNotice(null);
    try {
      const headers = {
        "Content-Type": "application/json",
        "User-Agent": "claude-code/2.1",
        "x-opusgen-sdk": "postbox-node 4.2",
      };
      await fetch("/api/sandbox/postbox/llms.txt", { headers });
      await fetch("/api/sandbox/postbox/docs/quickstart.md", { headers });
      const signup = (await (
        await fetch("/api/sandbox/postbox/signup", {
          method: "POST",
          headers,
          body: JSON.stringify({ name: "live-agent-session" }),
        })
      ).json()) as { account_id: string };

      const patchedQuickstart = data.patches.find((p) => p.patchId === "fix-215-quickstart-sdk")?.enabled;
      const keyRes = (await (
        await fetch("/api/sandbox/postbox/v1/api-keys", {
          method: "POST",
          headers,
          body: JSON.stringify({
            account_id: signup.account_id,
            ...(patchedQuickstart ? { scopes: ["send:email"] } : {}),
          }),
        })
      ).json()) as { api_key: string };

      const sendRes = await fetch("/api/sandbox/postbox/v1/send", {
        method: "POST",
        headers: { ...headers, Authorization: `Bearer ${keyRes.api_key}` },
        body: JSON.stringify({ to: "user@example.com", subject: "Password reset", text: "Reset link" }),
      });

      setNotice(
        sendRes.ok
          ? `Real agent session ${signup.account_id} succeeded (HTTP ${sendRes.status}) and promoted to working.`
          : `Real agent session ${signup.account_id} hit HTTP ${sendRes.status} on POST /v1/send (account stuck before first working call).`,
      );
      await refresh(workspaceId);
    } finally {
      setBusy(null);
    }
  }

  async function fireCustomerZeroPing() {
    setBusy("c0");
    setNotice(null);
    try {
      await fetch("/llms.txt", {
        headers: { Accept: "text/markdown", "User-Agent": "Claude-User/1.0" },
      });
      await fetch("/index.md", {
        headers: { Accept: "text/markdown", "User-Agent": "ChatGPT-User/1.0" },
      });
      setNotice("Sent real Customer Zero agent fetches to /llms.txt and /index.md — captured by proxy.ts.");
      setTimeout(() => void refresh(workspaceId), 400);
    } finally {
      setBusy(null);
    }
  }

  async function recordBillingWebhook(accountId: string) {
    setBusy(`bill:${accountId}`);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/webhooks/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, accountId, plan: "Scale", eventType: "invoice.paid" }),
      });
      if (res.ok) {
        setNotice(`Attributed $90/mo Scale invoice to first-touch agent account ${accountId}.`);
        await refresh(workspaceId);
      }
    } finally {
      setBusy(null);
    }
  }

  async function classifyAccountJourney(accountId: string) {
    setBusy(`clf:${accountId}`);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/journeys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, accountId }),
      });
      const json = (await res.json()) as { journey?: StoredJourney; error?: string };
      if (!res.ok || !json.journey) {
        setNotice(`Classifier notice: ${json.error ?? "Check GEMINI_API_KEY"}`);
      } else {
        setNotice(`Classified ${accountId} via ${json.journey.modelUsed}: ${json.journey.intent} (${json.journey.outcome}).`);
        await refresh(workspaceId);
      }
    } finally {
      setBusy(null);
    }
  }

  const { metrics, accounts, journeys, recentEvents } = data;
  const journeyByAccount = new Map(journeys.map((j) => [j.accountId, j]));
  const funnelSteps = [
    { label: "Docs reads", value: metrics.funnel.docsReads },
    { label: "Agent signups", value: metrics.funnel.signups },
    { label: "API keys", value: metrics.funnel.apiKeys },
    { label: "First working call", value: metrics.funnel.working },
    { label: "Paid", value: metrics.funnel.paid },
  ];
  const maxFunnel = Math.max(1, ...funnelSteps.map((s) => s.value));

  return (
    <div data-surface="paper" className="min-h-dvh bg-surface text-fg-body">
      <header className="sticky top-0 z-30 border-b border-hairline bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-page items-center justify-between gap-4 px-5 md:px-8 lg:px-10">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2.5 text-fg">
              <BrandMark />
              <span className="font-display text-[19px] font-semibold tracking-[-0.02em]">Opusgen</span>
            </Link>
            <span className="hidden h-4 w-px bg-hairline sm:block" />
            <span className="type-label hidden text-fg-muted sm:inline">Live Production Workspace · Engine 1</span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="type-label hidden items-center gap-1.5 rounded-control border border-hairline bg-raised px-2.5 py-1 text-fg-secondary md:inline-flex">
              <Radio className={cn("size-3", connected ? "text-fg" : "text-fg-muted")} />
              {connected ? "SSE live" : "Connecting"}
            </span>
            <Button asChild size="sm">
              <Link href="/report">
                <FlaskConical className="size-3.5" /> Live Agent Lab
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-page px-5 py-10 md:px-8 lg:px-10">
        {/* Top Row: Workspace Switcher + Live Traffic Trigger */}
        <div className="flex flex-col gap-5 border-b border-hairline pb-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="type-label text-fg-muted">Flight recorder · account-level attribution</p>
            <h1 className="type-h2 mt-2 text-fg">Production telemetry &amp; revenue</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-control border border-hairline bg-raised p-1">
              <button
                type="button"
                onClick={() => selectWorkspace("postbox-live")}
                className={cn(
                  "type-label rounded-[6px] px-3 py-1.5 transition-colors",
                  workspaceId === "postbox-live" ? "bg-ink text-paper" : "text-fg-secondary hover:text-fg",
                )}
              >
                postbox-live
              </button>
              <button
                type="button"
                onClick={() => selectWorkspace("opusgen-self")}
                className={cn(
                  "type-label rounded-[6px] px-3 py-1.5 transition-colors",
                  workspaceId === "opusgen-self" ? "bg-ink text-paper" : "text-fg-secondary hover:text-fg",
                )}
              >
                opusgen-self (Customer Zero)
              </button>
            </div>

            {workspaceId === "postbox-live" ? (
              <Button variant="secondary" size="sm" disabled={busy !== null} onClick={fireLiveAgentSession}>
                <Play className="size-3.5" />
                {busy === "traffic" ? "Sending real HTTP calls..." : "Run real agent HTTP session"}
              </Button>
            ) : (
              <Button variant="secondary" size="sm" disabled={busy !== null} onClick={fireCustomerZeroPing}>
                <Play className="size-3.5" />
                {busy === "c0" ? "Fetching /llms.txt..." : "Trigger Customer Zero agent request"}
              </Button>
            )}
          </div>
        </div>

        {notice ? (
          <div className="mt-5 rounded-control border border-hairline-strong bg-raised px-4 py-3 font-mono text-xs text-fg">
            {notice}
          </div>
        ) : null}

        {/* 4 Live KPIs */}
        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-card border border-hairline bg-raised p-5">
            <p className="type-label text-fg-muted">Ingested agent events</p>
            <p className="type-number mt-2 text-fg">{metrics.agentEvents}</p>
            <p className="type-label mt-2 text-fg-secondary">
              {data.bigQuery.configured ? `BigQuery synced (${data.bigQuery.streamedCount})` : "SQLite live · BigQuery ready"}
            </p>
          </div>
          <div className="rounded-card border border-hairline bg-raised p-5">
            <p className="type-label text-fg-muted">Agent-originated accounts</p>
            <p className="type-number mt-2 text-fg">{metrics.agentAccounts}</p>
            <p className="type-label mt-2 text-fg-secondary">First-touch attributed at signup</p>
          </div>
          <div className="rounded-card border border-hairline bg-raised p-5">
            <p className="type-label text-fg-muted">Key → first working call</p>
            <p className={cn("type-number mt-2", metrics.activationRatePct < 60 && metrics.funnel.apiKeys > 0 ? "text-accent" : "text-fg")}>
              {metrics.activationRatePct}%
            </p>
            <p className="type-label mt-2 text-fg-secondary">
              {metrics.funnel.working} of {metrics.funnel.apiKeys} API keys succeeded
            </p>
          </div>
          <div className="rounded-card border border-hairline bg-raised p-5">
            <p className="type-label text-fg-muted">Agent-sourced MRR</p>
            <p className="type-number mt-2 text-fg">${(metrics.agentMrrCents / 100).toLocaleString()}</p>
            <p className="type-label mt-2 text-fg-secondary">{metrics.funnel.paid} paid agent-started accounts</p>
          </div>
        </section>

        {/* Funnel + Top Errors */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <section className="rounded-panel border border-hairline bg-raised p-6 lg:col-span-7">
            <p className="type-label text-fg-muted">Live cross-surface funnel</p>
            <h2 className="type-h3 mt-1 text-fg">Docs to paid invoice</h2>
            <div className="mt-5 space-y-3.5">
              {funnelSteps.map((step) => (
                <div key={step.label} className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-4 text-sm text-fg">{step.label}</div>
                  <div className="col-span-6 h-3 overflow-hidden rounded-full bg-sunken">
                    <div
                      className={cn("h-full transition-all", step.label === "First working call" ? "bg-mark" : "bg-ink")}
                      style={{ width: `${Math.max(step.value > 0 ? 6 : 0, Math.round((step.value / maxFunnel) * 100))}%` }}
                    />
                  </div>
                  <div className="type-data col-span-2 text-right text-fg">{step.value}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-panel border border-hairline bg-raised p-6 lg:col-span-5">
            <p className="type-label text-fg-muted">Live failure breakdown</p>
            <h2 className="type-h3 mt-1 text-fg">Top error codes</h2>
            {metrics.topErrors.length === 0 ? (
              <p className="type-body mt-4 text-sm text-fg-secondary">No error codes recorded in this workspace yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-hairline">
                {metrics.topErrors.map((err) => (
                  <li key={err.code} className="flex items-center justify-between py-2.5 font-mono text-xs">
                    <span className="text-accent">{err.code}</span>
                    <span className="text-fg">{err.count}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 border-t border-hairline pt-4">
              <Link href="/report" className="type-label inline-flex items-center gap-1.5 text-fg hover:underline">
                Diagnose &amp; verify fixes in the Gemini Agent Lab <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </section>
        </div>

        {/* Agent-Originated Accounts + Gemma 4 Journey Classifier + Stripe Webhook */}
        <section className="mt-8 rounded-panel border border-hairline bg-raised">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3.5">
            <div>
              <h2 className="font-display text-base font-semibold text-fg">Agent-originated accounts</h2>
              <p className="type-label text-fg-muted">
                Classify any stitched journey with Gemma 4 / Gemini or trigger a Stripe billing webhook to attribute MRR
              </p>
            </div>
          </div>

          {accounts.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-fg-secondary">
              No accounts created yet. Click &ldquo;Run real agent HTTP session&rdquo; above to create and trace one live.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-hairline text-fg-muted">
                    <th className="type-label px-4 py-2.5">Account</th>
                    <th className="type-label px-4 py-2.5">Origin agent</th>
                    <th className="type-label px-4 py-2.5">Stage</th>
                    <th className="type-label px-4 py-2.5">MRR</th>
                    <th className="type-label px-4 py-2.5">Journey diagnosis</th>
                    <th className="type-label px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {accounts.slice(0, 15).map((acct) => {
                    const journey = journeyByAccount.get(acct.accountId);
                    return (
                      <tr key={acct.accountId} className="hover:bg-surface/60">
                        <td className="type-data px-4 py-3 text-fg">{acct.accountId}</td>
                        <td className="type-data px-4 py-3 text-fg-secondary">
                          {acct.originAgent} ({acct.originConfidence.toFixed(2)})
                        </td>
                        <td className="type-data px-4 py-3">
                          <span
                            className={cn(
                              "rounded-control border px-2 py-0.5 text-xs",
                              acct.lastError ? "border-mark text-accent" : "border-hairline text-fg",
                            )}
                          >
                            {acct.stage}
                          </span>
                        </td>
                        <td className="type-data px-4 py-3 text-fg">${(acct.mrrCents / 100).toFixed(0)}</td>
                        <td className="px-4 py-3 text-xs text-fg-secondary">
                          {journey ? (
                            <div>
                              <p className="font-medium text-fg">
                                {journey.intent} · <span className="font-mono">{journey.outcome}</span>
                              </p>
                              <p className="text-fg-muted">{journey.recommendedAction}</p>
                            </div>
                          ) : acct.lastError ? (
                            <span className="font-mono text-accent">{acct.lastError}</span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busy !== null}
                              onClick={() => classifyAccountJourney(acct.accountId)}
                              className="type-label inline-flex items-center gap-1 rounded-control border border-hairline px-2 py-1 text-fg hover:border-fg disabled:opacity-50"
                            >
                              <Sparkles className="size-3" />
                              {busy === `clf:${acct.accountId}` ? "Classifying..." : "Classify"}
                            </button>
                            <button
                              type="button"
                              disabled={busy !== null}
                              onClick={() => recordBillingWebhook(acct.accountId)}
                              className="type-label inline-flex items-center gap-1 rounded-control border border-hairline bg-surface px-2 py-1 text-fg hover:border-fg disabled:opacity-50"
                            >
                              <CreditCard className="size-3" />
                              +$90 MRR
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Raw Events */}
        <section className="mt-8 rounded-panel border border-hairline bg-raised">
          <div className="border-b border-hairline px-5 py-3.5">
            <h2 className="font-display text-base font-semibold text-fg">Live event ledger ({workspaceId})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-hairline text-fg-muted">
                  <th className="type-label px-4 py-2.5">Time</th>
                  <th className="type-label px-4 py-2.5">Agent</th>
                  <th className="type-label px-4 py-2.5">Signal (Conf)</th>
                  <th className="type-label px-4 py-2.5">Surface</th>
                  <th className="type-label px-4 py-2.5">Endpoint / Tool</th>
                  <th className="type-label px-4 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {recentEvents.slice(0, 15).map((ev) => {
                  const isErr = /^[45]\d\d$/.test(ev.statusCode) || ev.statusCode === "error";
                  return (
                    <tr key={ev.eventId} className="type-data">
                      <td className="px-4 py-2 text-fg-muted">{ev.ts.slice(11, 19)}</td>
                      <td className="px-4 py-2 text-fg">{ev.agentFamily}</td>
                      <td className="px-4 py-2 text-fg-secondary">
                        {ev.idMethod} ({ev.confidence.toFixed(2)})
                      </td>
                      <td className="px-4 py-2 text-fg-secondary">{ev.surface}</td>
                      <td className="px-4 py-2 text-fg">{ev.endpointOrTool}</td>
                      <td className={cn("px-4 py-2 text-right font-medium", isErr ? "text-accent" : "text-fg")}>
                        {ev.statusCode}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
