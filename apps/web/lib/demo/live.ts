// The live request feed. It starts with the hand-written backlog (Oct 9, 14:00 to 14:03:09 UTC)
// and keeps generating agent tasks from there, on a clock that runs in real time while the demo
// is open and visible. Merged fixes change what agents do next: after #214, an agent that hits
// the 403 reads the scope in the message, adds it, and its next send goes through.
//
// One feed per browser tab, shared by every page, read through useSyncExternalStore.

import { backlog } from "@/content/demo/backlog";
import { ACCOUNTS, ACCOUNTS_BY_ID, type Account } from "./accounts";
import { confidenceFor, type AgentId, type Cause, type IdMethod, type Surface } from "./model";
import { hash, rng, type Rng } from "./rng";
import { BACKLOG_START, DAY, NOW, SECOND } from "./time";

export type Req = {
  id: string;
  t: number;
  agent: AgentId;
  via: IdMethod;
  conf: number;
  surface: Surface;
  action: string;
  status: string;
  latency: number;
  /** The account the request belongs to. Docs reads before signup are stitched to it too. */
  account: string | null;
  /** Requests stitched into one agent task. */
  task: string;
  cause?: Cause;
  /** This request is the agent recovering from `cause`, after its fix merged. */
  recovered?: Cause;
  /** New account created by this request (signups by agents without an account yet). */
  created?: string;
  /** A 403 sent after #214 merged: the body names the missing scope. */
  scoped?: boolean;
};

export type Recovery = { account: string; cause: Cause; at: number };

export type FeedSnapshot = {
  rows: readonly Req[];
  recoveries: readonly Recovery[];
  /** Demo time of the latest change. */
  clock: number;
};

const MAX_ROWS = 400;

export function viaFor(agent: AgentId, surface: Surface, account?: Account): IdMethod {
  if (agent === "chatgpt-agent") return "signature";
  if (surface === "mcp") return "mcp.clientInfo";
  if (surface === "api") return account?.sdk === "MCP" ? "user-agent" : "user-agent+sdk";
  return "user-agent";
}

function latencyFor(r: Rng, surface: Surface, status: string) {
  if (status.startsWith("4")) return r.int(9, 38);
  if (surface === "docs") return r.int(14, 64);
  if (surface === "mcp") return r.int(88, 310);
  if (surface === "signup") return r.int(160, 420);
  return r.int(72, 280);
}

const reqId = (seed: string) => `req_${hash(seed).toString(36).padStart(7, "0").slice(0, 7)}${hash(`${seed}!`).toString(36).slice(0, 4)}`;

function makeReq(
  r: Rng,
  t: number,
  agent: AgentId,
  surface: Surface,
  action: string,
  status: string,
  account: string | null,
  task: string,
  extra: Partial<Req> = {},
): Req {
  const acct = account ? ACCOUNTS_BY_ID.get(account) : undefined;
  const via = viaFor(agent, surface, acct);
  return {
    id: reqId(`${t}-${agent}-${action}-${task}`),
    t,
    agent,
    via,
    conf: confidenceFor(agent, via),
    surface,
    action,
    status,
    latency: latencyFor(r, surface, status),
    account,
    task,
    ...extra,
  };
}

// ─── The backlog ─────────────────────────────────────────────────────────────────────────

function fromBacklog(): Req[] {
  const r = rng(140_000);
  return backlog
    .map(([time, agent, surface, action, status, account, task, cause]) => {
      const [h = 0, m = 0, s = 0] = time.split(":").map(Number);
      const t = BACKLOG_START + ((h - 14) * 3600 + m * 60 + s) * SECOND + r.int(0, 999);
      return makeReq(r, t, agent, surface, action, status, account, task ?? `task_${account?.slice(5) ?? "anon"}_1009`, cause ? { cause } : {});
    })
    .reverse();
}

export const BACKLOG: readonly Req[] = fromBacklog();
export const SERVER_SNAPSHOT: FeedSnapshot = { rows: BACKLOG, recoveries: [], clock: NOW };

// ─── Pools of accounts that can show up live ─────────────────────────────────────────────

const recent = (a: Account, days: number) => a.lastSeenAt > NOW - days * DAY || a.signedUpAt > NOW - days * DAY;
const POOLS = {
  working: ACCOUNTS.filter((a) => (a.stage === "working" || a.stage === "paid") && recent(a, 3)),
  "403-on-first-send": ACCOUNTS.filter((a) => a.stage === "key" && a.cause === "403-on-first-send" && recent(a, 4)),
  "deprecated-sdk-call": ACCOUNTS.filter((a) => a.stage === "key" && a.cause === "deprecated-sdk-call" && recent(a, 4)),
  "mcp-schema-mismatch": ACCOUNTS.filter((a) => a.stage === "key" && a.cause === "mcp-schema-mismatch" && recent(a, 4)),
};
// The two accounts the landing page shows hitting the 403 come back first.
const FIRST_403 = ["acct_a4e2", "acct_3e71"];

const DOCS = [
  "GET /llms.txt",
  "GET /docs/quickstart.md",
  "GET /docs/api/send.md",
  "GET /pricing",
  "GET /docs/domains.md",
  "GET /docs/webhooks.md",
  "GET /docs/sdks/node.md",
  "GET /docs/sdks/python.md",
  "GET /docs/templates.md",
];
const BROWSERS: AgentId[] = ["chatgpt-agent", "chatgpt-agent", "mcp-client", "claude-code", "codex", "cursor", "gemini-cli"];
const BUILDERS: AgentId[] = ["claude-code", "claude-code", "codex", "codex", "cursor", "gemini-cli"];

type Planned = Omit<Req, "id" | "via" | "conf" | "latency" | "t"> & { at: number };

// ─── The feed ────────────────────────────────────────────────────────────────────────────

type Listener = () => void;

class LiveFeed {
  private rows: Req[] = [...BACKLOG];
  private recoveries: Recovery[] = [];
  private snapshot: FeedSnapshot = SERVER_SNAPSHOT;
  private listeners = new Set<Listener>();
  private queue: Planned[] = [];
  private r = rng(20_261_009_14);
  private clock = NOW;
  private lastReal = 0;
  private nextTaskAt = NOW + 4 * SECOND;
  private timer = 0;
  private fixed = new Set<Cause>();
  private recentAccounts: string[] = [];
  private seq = 0;
  private first403 = [...FIRST_403];

  constructor() {
    // The landing page's newest row is order-notifier's 403. It reads the docs and tries again.
    this.queue.push(
      { at: NOW + 6 * SECOND, agent: "claude-code", surface: "docs", action: "GET /docs/errors/403.md", status: "200", account: "acct_a4e2", task: "task_a4e2_1009" },
    );
  }

  subscribe = (listener: Listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;
  getServerSnapshot = () => SERVER_SNAPSHOT;

  /** Demo time right now. */
  now() {
    if (this.timer && this.lastReal) return this.clock + (performance.now() - this.lastReal);
    return this.clock;
  }

  setFixed(fixed: ReadonlySet<Cause>) {
    const added = [...fixed].filter((cause) => !this.fixed.has(cause));
    this.fixed = new Set(fixed);
    // A deploy brings a wave of retries: agents stuck on the cause try again within seconds.
    const now = this.now();
    for (const cause of added) {
      if (cause === "403-on-first-send") {
        this.plan403(now + 4_000, `task_wave_${this.seq++}`);
        this.plan403(now + 15_000, `task_wave_${this.seq++}`);
      } else if (cause === "deprecated-sdk-call" || cause === "mcp-schema-mismatch") {
        this.planRecovery(cause, now + 6_000);
      }
    }
  }

  /** One stuck account recovering from a fixed cause, outside the regular task mix. */
  private planRecovery(cause: "deprecated-sdk-call" | "mcp-schema-mismatch", at: number) {
    const account = this.pickAccount(POOLS[cause]);
    if (!account) return;
    const task = `task_wave_${this.seq++}`;
    const { agent, id } = account;
    if (cause === "deprecated-sdk-call") {
      this.queue.push({ at, agent, surface: "docs", action: "GET /docs/quickstart.md", status: "200", account: id, task });
      this.queue.push({ at: at + 4_200, agent, surface: "api", action: "POST /v1/send", status: "202", account: id, task, recovered: cause });
    } else {
      this.queue.push({ at, agent, surface: "mcp", action: "tools/call send_email", status: "ok", account: id, task, recovered: cause });
    }
  }

  start() {
    if (this.timer) return;
    this.lastReal = performance.now();
    this.timer = window.setInterval(this.tick, 250);
  }

  stop() {
    if (!this.timer) return;
    this.tick();
    window.clearInterval(this.timer);
    this.timer = 0;
  }

  /** Back to the snapshot, for "Reset demo". */
  reset() {
    this.rows = [...BACKLOG];
    this.recoveries = [];
    this.queue = [];
    this.fixed = new Set();
    this.first403 = [...FIRST_403];
    this.publish();
  }

  private tick = () => {
    const real = performance.now();
    this.clock += real - this.lastReal;
    this.lastReal = real;

    while (this.nextTaskAt <= this.clock + 8 * SECOND) {
      this.plan(this.nextTaskAt);
      this.nextTaskAt += this.r.int(2600, 6200);
    }

    const due = this.queue.filter((p) => p.at <= this.clock).sort((a, b) => a.at - b.at);
    if (!due.length) return;
    this.queue = this.queue.filter((p) => p.at > this.clock);
    for (const planned of due) {
      const { at, ...rest } = planned;
      const req = makeReq(this.r, at, rest.agent, rest.surface, rest.action, rest.status, rest.account, rest.task, rest);
      this.rows.unshift(req);
      if (req.recovered && req.account) this.recoveries.unshift({ account: req.account, cause: req.recovered, at });
    }
    if (this.rows.length > MAX_ROWS) this.rows.length = MAX_ROWS;
    this.publish();
  };

  private publish() {
    this.snapshot = { rows: [...this.rows], recoveries: [...this.recoveries], clock: this.clock };
    for (const listener of this.listeners) listener();
  }

  private pickAccount(pool: readonly Account[]) {
    for (let tries = 0; tries < 8; tries++) {
      const account = this.r.pick(pool);
      if (!account) return undefined;
      const recovered = this.recoveries.some((rec) => rec.account === account.id);
      if (!this.recentAccounts.includes(account.id) && !recovered) {
        this.recentAccounts = [account.id, ...this.recentAccounts].slice(0, 12);
        return account;
      }
    }
    return undefined;
  }

  /** Plans one agent task starting at `start`: a handful of requests a few seconds apart. */
  private plan(start: number) {
    const r = this.r;
    const steps: Omit<Planned, "task">[] = [];
    let t = start;
    const gap = (min = 900, max = 6500) => (t += r.int(min, max));
    const task = `task_${(++this.seq).toString(36)}_${(start % 100000).toString(36)}`;
    const kind = r.weighted([30, 28, 6, 6, 14, 6, 5, 5]);

    if (kind === 0) {
      // Docs reads by agents that haven't signed up. Some guess a URL and get a 404.
      const agent = r.pick(BROWSERS);
      if (agent === "mcp-client") steps.push({ at: t, agent, surface: "mcp", action: "tools/list", status: "ok", account: null });
      else {
        const reads = r.int(1, 3);
        for (let i = 0; i < reads; i++) {
          steps.push({ at: i ? gap(700, 3200) : t, agent, surface: "docs", action: r.pick(DOCS), status: "200", account: null });
        }
        if (r.chance(0.12)) steps.push({ at: gap(), agent, surface: "docs", action: "GET /docs/api/send-email.md", status: "404", account: null });
      }
    } else if (kind === 1 || kind === 2 || kind === 3) {
      const account = this.pickAccount(POOLS.working);
      if (!account) return;
      const { agent, id } = account;
      const mcp = account.sdk === "MCP";
      if (kind === 1) {
        const sends = r.int(1, 3);
        for (let i = 0; i < sends; i++) {
          steps.push(
            mcp
              ? { at: i ? gap() : t, agent, surface: "mcp", action: "tools/call send_email", status: "ok", account: id }
              : { at: i ? gap() : t, agent, surface: "api", action: "POST /v1/send", status: "202", account: id },
          );
        }
      } else if (kind === 2) {
        const dom = `dom_${r.int(0, 0xfff).toString(16)}`;
        steps.push({ at: t, agent, surface: "api", action: "POST /v1/domains", status: "201", account: id });
        steps.push({ at: gap(), agent, surface: "api", action: `GET /v1/domains/${dom}`, status: "200", account: id });
        steps.push({ at: gap(4000, 9000), agent, surface: "api", action: `POST /v1/domains/${dom}/verify`, status: "200", account: id });
      } else {
        steps.push({ at: t, agent, surface: "api", action: r.chance(0.5) ? "POST /v1/webhooks" : "GET /v1/templates", status: r.chance(0.5) ? "201" : "200", account: id });
        steps.push({ at: gap(), agent, surface: "api", action: "POST /v1/send", status: "202", account: id });
      }
    } else if (kind === 4) {
      this.plan403(start, task);
      return;
    } else if (kind === 5) {
      // Deprecated SDK call: the build fails locally, so production only sees docs reads.
      const account = this.pickAccount(POOLS["deprecated-sdk-call"]);
      if (!account) return;
      const { agent, id } = account;
      if (this.fixed.has("deprecated-sdk-call")) {
        steps.push({ at: t, agent, surface: "docs", action: "GET /docs/quickstart.md", status: "200", account: id });
        steps.push({ at: gap(), agent, surface: "api", action: "POST /v1/send", status: "202", account: id, recovered: "deprecated-sdk-call" });
      } else {
        steps.push({ at: t, agent, surface: "docs", action: "GET /docs/quickstart.md", status: "200", account: id });
        steps.push({ at: gap(), agent, surface: "docs", action: "GET /docs/sdks/node.md", status: "200", account: id });
      }
    } else if (kind === 6) {
      const account = this.pickAccount(POOLS["mcp-schema-mismatch"]);
      if (!account) return;
      const { agent, id } = account;
      if (this.fixed.has("mcp-schema-mismatch")) {
        steps.push({ at: t, agent, surface: "mcp", action: "tools/call send_email", status: "ok", account: id, recovered: "mcp-schema-mismatch" });
      } else {
        steps.push({ at: t, agent, surface: "mcp", action: "tools/call send_email", status: "error", account: id, cause: "mcp-schema-mismatch" });
        steps.push({ at: gap(), agent, surface: "mcp", action: "tools/call send_email", status: "error", account: id, cause: "mcp-schema-mismatch" });
      }
    } else {
      // A new agent signs up. Its account joins the funnel at the next refresh.
      const agent = r.pick(BUILDERS);
      const created = `acct_${r.int(0, 0xffff).toString(16).padStart(4, "0")}`;
      steps.push({ at: t, agent, surface: "docs", action: r.pick(DOCS.slice(0, 2)), status: "200", account: null });
      steps.push({ at: gap(), agent, surface: "signup", action: r.chance(0.55) ? "POST /signup" : "POST /v1/accounts", status: "201", account: null, created });
    }

    for (const step of steps) this.queue.push({ ...step, task });
  }

  /** An account stuck on the 403 tries again. After #214 it reads the scope and recovers. */
  private plan403(start: number, task: string) {
    const r = this.r;
    const nextFeatured = this.first403.shift();
    const account = nextFeatured ? ACCOUNTS_BY_ID.get(nextFeatured) : this.pickAccount(POOLS["403-on-first-send"]);
    if (!account) return;
    const { agent, id } = account;
    const tasks = id === "acct_a4e2" ? "task_a4e2_1009" : id === "acct_3e71" ? "task_3e71_1009" : task;
    let t = start;
    const push = (step: Omit<Planned, "task" | "at">, wait: [number, number]) => {
      t += r.int(wait[0], wait[1]);
      this.queue.push({ ...step, at: t, task: tasks });
    };
    if (this.fixed.has("403-on-first-send")) {
      push({ agent, surface: "api", action: "POST /v1/send", status: "403", account: id, cause: "403-on-first-send", scoped: true }, [0, 0]);
      push({ agent, surface: "api", action: `PATCH /v1/api-keys/key_${id.slice(5)}`, status: "200", account: id }, [3500, 7000]);
      push({ agent, surface: "api", action: "POST /v1/send", status: "202", account: id, recovered: "403-on-first-send" }, [1500, 4000]);
    } else {
      const tries = r.int(2, 4);
      for (let i = 0; i < tries; i++) {
        push({ agent, surface: "api", action: "POST /v1/send", status: "403", account: id, cause: "403-on-first-send" }, i ? [900, 5000] : [0, 0]);
      }
      if (r.chance(0.5)) push({ agent, surface: "docs", action: "GET /docs/errors/403.md", status: "200", account: id }, [2000, 6000]);
    }
  }
}

let feed: LiveFeed | undefined;

/** The tab's feed. Created on first use in the browser; the server only ever sees the backlog. */
export function liveFeed() {
  feed ??= new LiveFeed();
  return feed;
}

/** Every live row for one account, newest first. */
export function rowsForAccount(rows: readonly Req[], account: string) {
  return rows.filter((row) => row.account === account);
}

/** Every live row in one task, oldest first. */
export function rowsForTask(rows: readonly Req[], task: string) {
  return rows.filter((row) => row.task === task).sort((a, b) => a.t - b.t);
}
