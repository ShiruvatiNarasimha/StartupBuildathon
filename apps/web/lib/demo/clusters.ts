// Per-cluster numbers, derived from the accounts and the lab so they agree with every other page.

import { ACCOUNTS } from "./accounts";
import { LAB_AGENTS, LAB_TASKS, type Run } from "./lab";
import { FUNNEL_AGENTS, STUCK, stageCounts, type Cause } from "./model";
import { DAYS, dayIndex } from "./time";

/** Accounts blocked by `cause`, by the day they made their API key. Sums to the cluster's total. */
export function blockedByDay(cause: Cause) {
  const days = Array.from({ length: DAYS }, () => 0);
  for (const account of ACCOUNTS) {
    if (account.stage !== "key" || account.cause !== cause || !account.keyAt) continue;
    const day = dayIndex(account.keyAt);
    days[day] = (days[day] ?? 0) + 1;
  }
  return days;
}

/** The most recently blocked accounts first. */
export function blockedAccounts(cause: Cause) {
  return ACCOUNTS.filter((a) => a.stage === "key" && a.cause === cause).sort((a, b) => (b.keyAt ?? 0) - (a.keyAt ?? 0));
}

/** Blocked accounts by agent, and the share of that agent's API keys they are. */
export function blockedByAgent(cause: Cause) {
  return FUNNEL_AGENTS.map((agent) => ({ agent, accounts: STUCK[agent][cause], rate: STUCK[agent][cause] / (stageCounts(agent).key || 1) }));
}

/** Failed trials for `cause` in a run, by task. */
export function labFailuresByTask(run: Run, cause: Cause) {
  return LAB_TASKS.map((task) => ({
    task,
    failures: LAB_AGENTS.reduce((sum, agent) => sum + run.matrix[agent][task].filter((c) => c === cause).length, 0),
  }));
}

/** Lab agents that failed at least one trial on `cause`. */
export function labAgentsAffected(run: Run, cause: Cause) {
  return LAB_AGENTS.filter((agent) => LAB_TASKS.some((task) => run.matrix[agent][task].includes(cause)));
}
