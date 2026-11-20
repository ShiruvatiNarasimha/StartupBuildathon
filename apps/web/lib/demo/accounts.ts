// The 1,860 agent-started accounts behind the funnel. Generated once, deterministically, around
// the hand-written accounts in content/demo/accounts.ts, so each agent's stage counts, causes and
// plans land exactly on the ledger in model.ts.

import { featuredAccounts, humanEvents, nameParts } from "@/content/demo/accounts";
import { longTail } from "@/content/demo/failures";
import { hash, rng, type Rng } from "./rng";
import {
  AGENT_METHODS,
  FUNNEL_AGENTS,
  HERO,
  PLAN_MIX,
  PLANS,
  STUCK,
  confidenceFor,
  stageCounts,
  type Cause,
  type FunnelAgent,
  type IdMethod,
  type Plan,
} from "./model";
import { BACKLOG_START, DAY, HOUR, MINUTE, SECOND, dayStart } from "./time";

export type Stage = "signup" | "key" | "working" | "paid";
export const STAGES: readonly Stage[] = ["signup", "key", "working", "paid"];

export type Account = {
  id: string;
  name: string;
  agent: FunnelAgent;
  /** The strongest signal that attributed the account to its agent. */
  via: IdMethod;
  conf: number;
  stage: Stage;
  /** Why a "key" account never made a working call. */
  cause?: Cause;
  /** For cause "other": what it was. */
  otherCause?: string;
  plan?: Plan;
  mrr: number;
  signupVia: "web" | "api";
  sdk: string;
  signedUpAt: number;
  keyAt?: number;
  firstCallAt?: number;
  paidAt?: number;
  /** Last request before the live window (14:00 on Oct 9). Live rows can be newer. */
  lastSeenAt: number;
  /** Requests before the live window. */
  requests: number;
  humans: readonly { at: number; text: string }[];
  /** Everything this account did is in the live backlog. */
  live?: boolean;
  featured?: boolean;
};

type Slot = { stage: Stage; cause?: Cause; plan?: Plan };

/** Every stage, cause and plan an agent's accounts must fill, per the ledger. */
function slotsFor(agent: FunnelAgent): Slot[] {
  const counts = stageCounts(agent);
  const slots: Slot[] = [];
  for (const [plan, n] of Object.entries(PLAN_MIX[agent]) as [Plan, number][]) {
    for (let i = 0; i < n; i++) slots.push({ stage: "paid", plan });
  }
  for (let i = 0; i < counts.workingOnly; i++) slots.push({ stage: "working" });
  for (const [cause, n] of Object.entries(STUCK[agent]) as [Cause, number][]) {
    for (let i = 0; i < n; i++) slots.push({ stage: "key", cause });
  }
  for (let i = 0; i < counts.signupOnly; i++) slots.push({ stage: "signup" });
  return slots;
}

// Signup days follow agent traffic: the hero chart's daily series.
const TRAFFIC = HERO.chart.agents;
// UTC hours, busier while the US and Europe are both awake.
const HOURS = [3, 2, 2, 2, 2, 3, 4, 5, 6, 7, 8, 9, 9, 10, 10, 10, 10, 9, 9, 8, 7, 6, 5, 4];
// Accounts must leave room before the live window, and paid ones need days to convert.
const LATEST = BACKLOG_START - 10 * MINUTE;

function signupTime(r: Rng, slot: Slot) {
  const weights = TRAFFIC.map((w, day) => {
    // Stuck accounts pile up after Oct 1, when codex vNext started failing on /v1/send.
    if (slot.stage === "key") return day >= 21 ? w * 1.35 : w;
    // Paid accounts signed up earlier: conversion takes days.
    if (slot.stage === "paid") return day <= 27 ? w * (1 + (27 - day) / 18) : 0;
    return w;
  });
  const day = r.weighted(weights);
  const t = dayStart(day) + r.weighted(HOURS) * HOUR + r.int(0, 3599) * SECOND;
  return Math.min(t, LATEST - r.int(0, 600) * MINUTE);
}

function pickMethod(r: Rng, agent: FunnelAgent): IdMethod {
  const methods = AGENT_METHODS[agent];
  return methods[r.weighted(methods.map(([, w]) => w))]?.[0] ?? "user-agent";
}

const SDKS = ["postbox-node 4.2", "postbox-python 2.1", "postbox-go 1.4", "postbox-ruby 1.2"];

function generate(): Account[] {
  const r = rng(20_261_009);
  const usedIds = new Set(featuredAccounts.map((a) => a.id));
  const usedNames = new Set(featuredAccounts.map((a) => a.name));

  const newId = () => {
    for (;;) {
      const id = `acct_${r.int(0, 0xffff).toString(16).padStart(4, "0")}`;
      if (!usedIds.has(id)) {
        usedIds.add(id);
        return id;
      }
    }
  };
  const newName = () => {
    for (;;) {
      const base = `${r.pick(nameParts.first)}-${r.pick(nameParts.second)}`;
      const name = r.chance(0.42) ? `${base}-${r.pick(nameParts.third)}` : base;
      if (!usedNames.has(name)) {
        usedNames.add(name);
        return name;
      }
    }
  };

  const accounts: Account[] = [];

  for (const agent of FUNNEL_AGENTS) {
    const slots = slotsFor(agent);
    // Featured accounts take their slots first, so the totals still land on the ledger.
    for (const featured of featuredAccounts.filter((a) => a.agent === agent)) {
      const index = slots.findIndex(
        (s) => s.stage === featured.stage && s.cause === featured.cause && s.plan === featured.plan,
      );
      if (index < 0) throw new Error(`No ${featured.stage} slot left for featured account ${featured.id}`);
      slots.splice(index, 1);
      const lastEvent = Math.max(featured.signedUpAt, featured.keyAt ?? 0, featured.firstCallAt ?? 0, featured.paidAt ?? 0);
      accounts.push({
        ...featured,
        conf: confidenceFor(agent, featured.via),
        mrr: featured.plan ? PLANS[featured.plan] : 0,
        // History accounts were last seen the day before the live window, unless set.
        lastSeenAt: featured.lastSeenAt ?? (featured.live ? lastEvent : Math.max(lastEvent, BACKLOG_START - r.int(40, 900) * MINUTE)),
        featured: true,
      });
    }

    for (const slot of r.shuffle(slots)) {
      const via = pickMethod(r, agent);
      const signedUpAt = signupTime(r, slot);
      const reached = STAGES.indexOf(slot.stage);
      const keyAt = reached >= 1 ? signedUpAt + r.int(8, 45) * SECOND : undefined;
      let firstCallAt: number | undefined;
      let paidAt: number | undefined;
      if (keyAt && reached >= 2) {
        firstCallAt = keyAt + (r.chance(0.85) ? r.int(12, 200) * SECOND : r.int(1, 40) * HOUR);
        firstCallAt = Math.min(firstCallAt, LATEST - HOUR);
      }
      if (firstCallAt && reached >= 3) {
        paidAt = firstCallAt + r.range(0.4, 9) * DAY;
        if (paidAt > LATEST - HOUR) paidAt = firstCallAt + r.range(0.2, 0.9) * (LATEST - HOUR - firstCallAt);
      }

      const last = paidAt ?? firstCallAt ?? keyAt ?? signedUpAt;
      let lastSeenAt: number;
      if (slot.stage === "signup") lastSeenAt = signedUpAt + r.int(20, 240) * SECOND;
      else if (slot.stage === "key") {
        lastSeenAt = last + r.int(30, 420) * SECOND;
        // Some come back days later and hit the same wall.
        if (r.chance(0.2)) lastSeenAt += r.range(1, 6) * DAY;
      } else {
        // Working accounts keep sending; most were active in the last three days.
        lastSeenAt = r.chance(0.7) ? LATEST - r.range(0, 3) * DAY : last + r.range(0, 1) * (LATEST - last);
      }
      lastSeenAt = Math.max(last, Math.min(lastSeenAt, LATEST));

      const humans: { at: number; text: string }[] = [];
      if (paidAt && r.chance(0.55)) humans.push({ at: paidAt - r.int(3, 20) * MINUTE, text: humanEvents.card });
      if (paidAt && r.chance(0.1)) humans.push({ at: Math.min(paidAt + r.range(0.5, 4) * DAY, lastSeenAt), text: humanEvents.teammate });
      if (slot.stage === "working" && r.chance(0.12)) humans.push({ at: (firstCallAt ?? signedUpAt) + r.range(0.1, 2) * DAY, text: humanEvents.dashboard });
      if (slot.stage === "key" && r.chance(0.04)) humans.push({ at: (keyAt ?? signedUpAt) + r.int(5, 90) * MINUTE, text: humanEvents.left });

      const requests =
        slot.stage === "signup" ? r.int(3, 7) : slot.stage === "key" ? r.int(6, 24) : slot.stage === "working" ? r.int(18, 260) : r.int(140, 2600);

      accounts.push({
        id: newId(),
        name: newName(),
        agent,
        via,
        conf: confidenceFor(agent, via),
        stage: slot.stage,
        cause: slot.cause,
        plan: slot.plan,
        mrr: slot.plan ? PLANS[slot.plan] : 0,
        signupVia: r.chance(0.55) ? "web" : "api",
        sdk: via === "mcp.clientInfo" ? "MCP" : (SDKS[r.weighted([55, 25, 12, 8])] ?? "postbox-node 4.2"),
        signedUpAt,
        keyAt,
        firstCallAt,
        paidAt,
        lastSeenAt,
        requests,
        humans: humans.filter((h) => h.at <= LATEST).sort((a, b) => a.at - b.at),
      });
    }
  }

  accounts.sort((a, b) => b.signedUpAt - a.signedUpAt);

  // The long tail splits exactly as the failures page lists it.
  const tail = accounts.filter((a) => a.cause === "other");
  let i = 0;
  for (const { label, accounts: n } of longTail) {
    for (let k = 0; k < n && i < tail.length; k++, i++) (tail[i] as Account).otherCause = label;
  }
  return accounts;
}

export const ACCOUNTS: readonly Account[] = generate();
export const ACCOUNTS_BY_ID: ReadonlyMap<string, Account> = new Map(ACCOUNTS.map((a) => [a.id, a]));

export function getAccount(id: string) {
  return ACCOUNTS_BY_ID.get(id);
}

/** Accounts that reached at least `stage`. */
export function reached(account: Account, stage: Stage) {
  return STAGES.indexOf(account.stage) >= STAGES.indexOf(stage);
}

/** A stable per-account random source, for details generated on demand (journeys). */
export function accountRng(account: Account) {
  return rng(hash(account.id));
}

if (process.env.NODE_ENV !== "production") {
  const total = ACCOUNTS.length;
  const expected = stageCounts("All agents").signup;
  if (total !== expected) throw new Error(`Demo has ${total} accounts, the ledger says ${expected}`);
}
