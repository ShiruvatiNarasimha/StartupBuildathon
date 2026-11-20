// Interface words for the benchmark and sources pages. Reasons and the top fix come from the
// landing page's sample report for email APIs, so the two agree.

import { landing } from "@/content/landing";

const email = landing.report.categories.find((c) => c.id === "email") ?? landing.report.categories[0];

function alertToast() {
  const alert = landing.how.extras.find((extra) => extra.key === "alerts");
  return alert && "toast" in alert ? alert.toast : undefined;
}

export const benchmarkCopy = {
  title: "Benchmark",
  sub: "Which email API agents pick when the prompt names none. 100 open prompts a night, 20 per agent, in the same sandboxes as the lab.",
  fictional: "Relaymail, Sendwell and Letterkit are fictional vendors, like Postbox.",
  share: {
    title: "Pick share",
    sub: (run: number) => `Run ${run}`,
    you: "you",
    rank: (rank: number, of: number) => `${rank} of ${of}`,
    rankLabel: "Postbox's rank",
  },
  trend: {
    title: "By night",
    you: "Postbox",
    leader: "Relaymail",
  },
  reasons: {
    title: "Why agents skipped Postbox",
    sub: "From the agents' own reasoning in the lab",
    items: email?.reasons ?? [],
    runs: "of runs",
    fixedNote: (n: string) => `Fixed in #${n}`,
    // The report's third reason predates #198, which made every docs page Markdown.
    fixedBy: [null, null, "198"] as readonly (string | null)[],
  },
  topFix: {
    title: "The fix that would move you most",
    text: email?.fix ?? "",
    open: (n: string) => `Open #${n}`,
    merged: (n: string) => `Merged #${n}. The next run measures it.`,
  },
  byAgent: {
    title: "By agent",
    sub: "Picks out of 20 open prompts",
    columns: { agent: "Agent", postbox: "Postbox", top: "Most picked", split: "Split" },
  },
};

export const sourcesCopy = {
  title: "Sources",
  sub: "Where Opusgen sees agents. Each source is a few lines in front of something Postbox already runs.",
  table: {
    title: "Connected",
    columns: { source: "Source", where: "Covers", via: "Installed as", events: "Requests, 30 days", last: "Last request", status: "Status" },
    healthy: "Healthy",
    rows: [
      { id: "docs", name: "Docs", where: "/docs, /llms.txt, /pricing", via: "Next.js proxy", weight: 61 },
      { id: "api", name: "API", where: "/v1/*", via: "Cloudflare Worker", weight: 31 },
      { id: "mcp", name: "MCP server", where: "send_email, create_domain, list_templates", via: "@opusgen/mcp", weight: 6 },
      { id: "signup", name: "Signup and billing", where: "/signup, /v1/accounts, billing webhooks", via: "Webhook", weight: 2 },
    ],
  },
  install: {
    title: "Install",
    sub: "The edge snippet, as Postbox installed it",
    copy: "Copy",
    copied: "Copied",
  },
  identify: {
    title: "Agent identification",
    threshold: "Minimum confidence",
    thresholdNote: "Requests below this count as an unidentified agent.",
    signatures: "Verify agent signatures (Web Bot Auth)",
    signaturesNote: "Signed requests are matched with near certainty.",
    unnamed: "Count unnamed MCP clients as agents",
    unnamedNote: "Clients that send no product name, scored at 0.84.",
    saved: "Saved. New requests use the new setting.",
  },
  alerts: {
    title: "Alerts",
    items: [
      { id: "model", label: "A model release changes how agents use Postbox", on: true },
      { id: "cluster", label: "A new failure cluster appears", on: true },
      { id: "lift", label: "A merged fix loses its lift in the lab", on: false },
    ],
    destination: "Sent to the team's alerts channel and by email",
    lastTitle: "Last alert",
    // The landing page's model-release alert: Oct 1, the morning after codex vNext shipped.
    last: alertToast(),
    lastDate: "Oct 1",
  },
  privacy: {
    title: landing.install.privacy.title,
    sees: landing.install.privacy.sees,
    never: landing.install.privacy.never,
  },
};
