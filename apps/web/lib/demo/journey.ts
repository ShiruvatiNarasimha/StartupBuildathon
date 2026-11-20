// An account's history before the live window, rebuilt on demand from what the dataset knows
// about it: when it signed up, made its key, first worked and paid, and what blocked it.
// Repeated requests collapse into one line with a count, as Opusgen shows them.

import { accountRng, type Account } from "./accounts";
import { PLANS, type Surface } from "./model";
import { BACKLOG_START, DAY, HOUR, MINUTE, SECOND, dayIndex, dayStart } from "./time";

export type JourneyEvent = {
  t: number;
  surface: Surface;
  action: string;
  status: string;
  /** Collapsed repeats of the same request. */
  count?: number;
  /** A step of the funnel: signup, key, first working call, paid. */
  milestone?: "signup" | "key" | "working" | "paid";
  failed?: boolean;
  /** People and billing events carry text instead of a request. */
  text?: string;
};

const DOCS = ["GET /llms.txt", "GET /docs/quickstart.md", "GET /docs/api/send.md", "GET /docs/authentication.md", "GET /pricing"];

const OTHER: Record<string, (t: number) => JourneyEvent[]> = {
  "Domain never verified": (t) => [
    { t, surface: "api", action: "POST /v1/domains", status: "201" },
    { t: t + 40 * SECOND, surface: "api", action: "GET /v1/domains/dom_4e1", status: "200", count: 5, text: "status: pending" },
  ],
  "Rate limited on a burst send": (t) => [{ t, surface: "api", action: "POST /v1/send", status: "429", count: 6, failed: true }],
  "Webhook URL rejected": (t) => [{ t, surface: "api", action: "POST /v1/webhooks", status: "422", count: 3, failed: true }],
  "Called the EU endpoint with a US key": (t) => [{ t, surface: "api", action: "POST eu.api/v1/send", status: "401", count: 3, failed: true }],
};

export function journeyFor(account: Account): JourneyEvent[] {
  if (account.live) return [];
  const r = accountRng(account);
  const events: JourneyEvent[] = [];
  const mcp = account.sdk === "MCP";

  // Session one: read, sign up, make a key.
  let t = account.signedUpAt - r.int(25, 70) * SECOND;
  const reads = r.int(2, 4);
  for (let i = 0; i < reads; i++) {
    events.push({ t, surface: "docs", action: i === 0 ? "GET /llms.txt" : (DOCS[r.int(1, DOCS.length - 1)] ?? "GET /docs/quickstart.md"), status: "200" });
    t += r.int(3, 12) * SECOND;
  }
  events.push({
    t: account.signedUpAt,
    surface: "signup",
    action: account.signupVia === "web" ? "POST /signup" : "POST /v1/accounts",
    status: "201",
    milestone: "signup",
  });
  if (!account.keyAt) {
    events.push({ t: account.signedUpAt + r.int(20, 90) * SECOND, surface: "docs", action: "GET /docs/authentication.md", status: "200" });
    return withPeople(account, events);
  }
  events.push({ t: account.keyAt, surface: "api", action: "POST /v1/api-keys", status: "201", milestone: "key" });
  const first = account.keyAt + r.int(10, 25) * SECOND;

  if (account.stage === "key") {
    if (account.cause === "403-on-first-send") {
      events.push({ t: first, surface: "api", action: "POST /v1/send", status: "403", count: r.int(3, 5), failed: true });
      events.push({ t: first + r.int(30, 60) * SECOND, surface: "docs", action: "GET /docs/errors/403.md", status: "200" });
      if (account.lastSeenAt - account.keyAt > DAY) {
        events.push({ t: account.lastSeenAt - r.int(1, 4) * MINUTE, surface: "api", action: "POST /v1/send", status: "403", count: r.int(2, 3), failed: true });
      }
    } else if (account.cause === "deprecated-sdk-call") {
      events.push({ t: first, surface: "docs", action: "GET /docs/sdks/node.md", status: "200" });
      events.push({ t: first + r.int(20, 50) * SECOND, surface: "docs", action: "GET /docs/api/send.md", status: "200" });
    } else if (account.cause === "mcp-schema-mismatch") {
      events.push({ t: first, surface: "mcp", action: "tools/list", status: "ok" });
      events.push({ t: first + 6 * SECOND, surface: "mcp", action: "tools/call send_email", status: "error", count: r.int(2, 4), failed: true });
    } else {
      events.push(...(OTHER[account.otherCause ?? ""] ?? OTHER["Domain never verified"] ?? (() => []))(first));
    }
    return withPeople(account, events);
  }

  // Working accounts: the first working call, then the days they kept sending.
  const firstCall = account.firstCallAt ?? first;
  events.push({
    t: firstCall,
    surface: mcp ? "mcp" : "api",
    action: mcp ? "tools/call send_email" : "POST /v1/send",
    status: mcp ? "ok" : "202",
    milestone: "working",
  });
  const lastDay = Math.min(dayIndex(account.lastSeenAt), dayIndex(BACKLOG_START - MINUTE));
  for (let day = dayIndex(firstCall) + 1; day <= lastDay; day++) {
    if (!r.chance(account.stage === "paid" ? 0.75 : 0.55)) continue;
    const at = Math.min(account.lastSeenAt, dayStart(day) + r.int(8, 22) * HOUR + r.int(0, 3599) * SECOND);
    events.push({
      t: at,
      surface: mcp ? "mcp" : "api",
      action: mcp ? "tools/call send_email" : "POST /v1/send",
      status: mcp ? "ok" : "202",
      count: account.stage === "paid" ? r.int(20, 260) : r.int(2, 40),
    });
  }
  if (account.paidAt && account.plan) {
    events.push({
      t: account.paidAt,
      surface: "billing",
      action: "subscription.created",
      status: "ok",
      milestone: "paid",
      text: `${account.plan} · $${PLANS[account.plan]}/mo`,
    });
  }
  return withPeople(account, events);
}

function withPeople(account: Account, events: JourneyEvent[]) {
  for (const person of account.humans) events.push({ t: person.at, surface: "dashboard", action: "", status: "", text: person.text });
  return events.sort((a, b) => a.t - b.t);
}
