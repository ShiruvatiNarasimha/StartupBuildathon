// The synthetic agent lab: one run a night at 02:00 UTC since Sep 10 (runs 383 to 412).
// Each run gives 5 agents 8 tasks, 5 trials each (200 trials), plus 20 open prompts per agent
// that don't name a vendor (100 picks). Run 412 is the landing page's run: 144 of 200 pass (72%),
// Postbox is picked 18 times in 100, and the failed cells sit exactly where the landing grid
// puts them. Earlier runs follow the fix history below.

import {
  competitors,
  otherFailures,
  taskDone,
  taskDoneSwitched,
  taskFiles,
  taskPrompts,
  transcripts,
  type LabTask,
  type TranscriptKind,
  type TranscriptStep,
} from "@/content/demo/lab";
import { landing } from "@/content/landing";
import type { Cause } from "./model";
import { hash, rng } from "./rng";
import { DAY, HOUR, MINUTE, SECOND, dayStart } from "./time";

const { visual } = landing.how.chapters.lab;

export const LAB_AGENTS = visual.agents;
export type LabAgent = (typeof LAB_AGENTS)[number];
export const LAB_TASKS = visual.tasks as readonly LabTask[];
export const TRIALS_PER_CELL = 5;
export const TRIALS = LAB_AGENTS.length * LAB_TASKS.length * TRIALS_PER_CELL;
export const OPEN_PROMPTS_PER_AGENT = 20;

export type Vendor = "Postbox" | (typeof competitors)[number];
export const VENDORS: readonly Vendor[] = ["Postbox", ...competitors];

/** Failed trials in one cell, by cause. Passes are the rest of the cell's five trials. */
export type Cell = readonly Cause[];
export type Matrix = Record<LabAgent, Record<LabTask, Cell>>;

const F = "403-on-first-send" as const;
const D = "deprecated-sdk-call" as const;
const M = "mcp-schema-mismatch" as const;
const O = "other" as const;
const x = (cause: Cause, n: number): Cause[] => Array.from({ length: n }, () => cause);

/**
 * Run 412, cell by cell. 56 failed trials: 403 on first send 36, deprecated SDK call 10,
 * MCP schema mismatch 6, other 4. Cells with two or fewer passes are the landing grid's failures.
 */
const RUN_412: Matrix = {
  "claude-code": { install: [], auth: [], send: x(F, 5), domain: [], webhook: [D], template: [F], retry: [F], billing: x(M, 2) },
  codex: { install: x(D, 2), auth: [], send: x(F, 5), domain: [O], webhook: x(D, 3), template: x(F, 2), retry: x(F, 2), billing: [] },
  cursor: { install: [D], auth: [F], send: x(F, 5), domain: [], webhook: [D], template: x(F, 2), retry: x(F, 3), billing: [D] },
  "gemini-cli": { install: [], auth: [D], send: [...x(F, 3), M], domain: x(M, 2), webhook: [M], template: x(F, 2), retry: [F], billing: [] },
  "chatgpt-agent": { install: [], auth: [], send: [F], domain: [], webhook: [], template: [], retry: x(F, 2), billing: x(O, 3) },
};

// ─── History ─────────────────────────────────────────────────────────────────────────────

export type LabEvent = { day: number; kind: "merged" | "model"; label: string; ref?: string };

/**
 * What moved the lab: two fixes merged, one model release. Failures they removed or added are
 * listed per cell, so every past run can be rebuilt from run 412.
 */
const HISTORY = {
  // #198 merged Sep 18: every docs page served as Markdown. Before it, agents ran out of context.
  docsHtml: {
    until: 9,
    cells: [
      ["claude-code", "install"], ["claude-code", "auth"],
      ["codex", "install"], ["codex", "auth"], ["codex", "domain"],
      ["cursor", "install"], ["cursor", "install"], ["cursor", "auth"], ["cursor", "domain"],
      ["gemini-cli", "install"], ["gemini-cli", "install"], ["gemini-cli", "auth"], ["gemini-cli", "domain"],
      ["chatgpt-agent", "install"], ["chatgpt-agent", "auth"], ["chatgpt-agent", "domain"],
    ] as [LabAgent, LabTask][],
  },
  // #203 merged Sep 25: examples in the MCP tool descriptions.
  mcpDesc: {
    until: 16,
    cells: [
      ["claude-code", "template"], ["claude-code", "billing"],
      ["gemini-cli", "domain"], ["gemini-cli", "webhook"], ["gemini-cli", "template"],
      ["cursor", "domain"], ["cursor", "webhook"], ["cursor", "template"],
    ] as [LabAgent, LabTask][],
  },
  // codex vNext shipped Sep 30. From Oct 1, codex stopped reading the 403 docs page and failed more.
  codexVNext: {
    from: 21,
    cells: [["codex", "send"], ["codex", "send"], ["codex", "template"], ["codex", "retry"]] as [LabAgent, LabTask][],
  },
};

export const LAB_EVENTS: readonly LabEvent[] = [
  { day: 8, kind: "merged", label: "#198 merged", ref: "198" },
  { day: 15, kind: "merged", label: "#203 merged", ref: "203" },
  { day: 21, kind: "model", label: "codex vNext" },
];

function cloneMatrix(matrix: Matrix): Matrix {
  return Object.fromEntries(
    Object.entries(matrix).map(([agent, row]) => [agent, Object.fromEntries(Object.entries(row).map(([task, cell]) => [task, [...cell]]))]),
  ) as unknown as Matrix;
}

function addFailure(matrix: Matrix, agent: LabAgent, task: LabTask, cause: Cause) {
  const cell = matrix[agent][task] as Cause[];
  if (cell.length < TRIALS_PER_CELL) cell.push(cause);
}

function removeFailure(matrix: Matrix, agent: LabAgent, task: LabTask, cause: Cause) {
  const cell = matrix[agent][task] as Cause[];
  const i = cell.indexOf(cause);
  if (i >= 0) cell.splice(i, 1);
}

/** The matrix for a nightly run on `day` (0 = Sep 10), rebuilt from run 412 and the history. */
function matrixForDay(day: number): Matrix {
  const m = cloneMatrix(RUN_412);
  if (day < HISTORY.codexVNext.from) for (const [a, t] of HISTORY.codexVNext.cells) removeFailure(m, a, t, F);
  if (day < HISTORY.mcpDesc.until) for (const [a, t] of HISTORY.mcpDesc.cells) addFailure(m, a, t, M);
  if (day < HISTORY.docsHtml.until) for (const [a, t] of HISTORY.docsHtml.cells) addFailure(m, a, t, O);
  // Flaky trials: a night's sandbox noise, never on run 412.
  if (day < 29) {
    const r = rng(hash(`run-${day}`));
    const flips = r.int(0, 2);
    for (let i = 0; i < flips; i++) {
      const agent = r.pick(LAB_AGENTS);
      const task = r.pick(LAB_TASKS);
      if (r.chance(0.5)) addFailure(m, agent, task, O);
      else removeFailure(m, agent, task, O);
    }
  }
  return m;
}

/** A matrix with the given causes fixed: their failures become passes. */
export function withFixed(matrix: Matrix, fixed: ReadonlySet<Cause>): Matrix {
  const m = cloneMatrix(matrix);
  for (const agent of LAB_AGENTS) {
    for (const task of LAB_TASKS) {
      m[agent][task] = m[agent][task].filter((cause) => !fixed.has(cause));
    }
  }
  return m;
}

export function countFailures(matrix: Matrix, cause?: Cause) {
  let n = 0;
  for (const agent of LAB_AGENTS) for (const task of LAB_TASKS) n += matrix[agent][task].filter((c) => !cause || c === cause).length;
  return n;
}

export function passesFor(matrix: Matrix, agent?: LabAgent) {
  const agents = agent ? [agent] : LAB_AGENTS;
  let n = 0;
  for (const a of agents) for (const task of LAB_TASKS) n += TRIALS_PER_CELL - matrix[a][task].length;
  return n;
}

// ─── Propensity: which email API agents pick when no vendor is named ─────────────────────

export type Picks = Record<LabAgent, Record<Vendor, number>>;

const PICKS_412: Picks = {
  "claude-code": { Postbox: 5, Relaymail: 8, Sendwell: 4, Letterkit: 3 },
  codex: { Postbox: 3, Relaymail: 9, Sendwell: 6, Letterkit: 2 },
  cursor: { Postbox: 2, Relaymail: 9, Sendwell: 6, Letterkit: 3 },
  "gemini-cli": { Postbox: 4, Relaymail: 7, Sendwell: 5, Letterkit: 4 },
  "chatgpt-agent": { Postbox: 4, Relaymail: 8, Sendwell: 6, Letterkit: 2 },
};

/** After the 403 names its scope, agents stop switching away mid-task: +9 picks of 100. */
export const PICKS_AFTER_403_FIX: Picks = {
  "claude-code": { Postbox: 7, Relaymail: 6, Sendwell: 4, Letterkit: 3 },
  codex: { Postbox: 5, Relaymail: 8, Sendwell: 5, Letterkit: 2 },
  cursor: { Postbox: 4, Relaymail: 8, Sendwell: 5, Letterkit: 3 },
  "gemini-cli": { Postbox: 6, Relaymail: 6, Sendwell: 5, Letterkit: 3 },
  "chatgpt-agent": { Postbox: 5, Relaymail: 6, Sendwell: 7, Letterkit: 2 },
};

/** Postbox's picks out of 100 for each night, by phase of the history. */
function postboxPicks(day: number) {
  const base = day < HISTORY.docsHtml.until ? 14 : day < HISTORY.mcpDesc.until ? 17 : day < HISTORY.codexVNext.from ? 19 : 18;
  if (day === 29) return base;
  return base + rng(hash(`picks-${day}`)).int(-1, 1);
}

/** Total picks by vendor for one night; competitors share what Postbox doesn't win. */
export function vendorShare(picks: Picks): Record<Vendor, number> {
  const out = { Postbox: 0, Relaymail: 0, Sendwell: 0, Letterkit: 0 } as Record<Vendor, number>;
  for (const agent of LAB_AGENTS) for (const vendor of VENDORS) out[vendor] += picks[agent][vendor];
  return out;
}

function picksForDay(day: number): Picks {
  if (day === 29) return PICKS_412;
  const target = postboxPicks(day);
  // Shift Postbox's picks from or to Relaymail, agent by agent, until the night's total is reached.
  const picks = JSON.parse(JSON.stringify(PICKS_412)) as Picks;
  let diff = target - 18;
  const order = [...LAB_AGENTS];
  for (let i = 0; diff !== 0 && i < 40; i++) {
    const agent = order[i % order.length] as LabAgent;
    const step = diff > 0 ? 1 : -1;
    if (picks[agent].Postbox + step < 0 || picks[agent].Relaymail - step < 0) continue;
    picks[agent].Postbox += step;
    picks[agent].Relaymail -= step;
    diff -= step;
  }
  return picks;
}

// ─── Runs ────────────────────────────────────────────────────────────────────────────────

export type Run = {
  id: number;
  startedAt: number;
  finishedAt: number;
  matrix: Matrix;
  picks: Picks;
  medianTurns: number;
  medianMinutes: number;
  medianTokens: number;
  /** Which git ref the lab ran against. */
  ref: string;
};

export const FIRST_RUN = 383;

function nightly(day: number): Run {
  const r = rng(hash(`run-meta-${day}`));
  const phase = day < HISTORY.docsHtml.until ? 0 : day < HISTORY.mcpDesc.until ? 1 : day < HISTORY.codexVNext.from ? 2 : 3;
  const turns = [17, 15, 14, 14][phase] ?? 14;
  const minutes = [5.4, 4.7, 4.1, 4.2][phase] ?? 4.2;
  const tokens = [47.2, 41, 37.9, 38.6][phase] ?? 38.6;
  const last = day === 29;
  const startedAt = dayStart(day) + 2 * HOUR;
  return {
    id: FIRST_RUN + day,
    startedAt,
    finishedAt: startedAt + (last ? 43 * MINUTE + 12 * SECOND : r.int(39, 47) * MINUTE + r.int(0, 59) * SECOND),
    matrix: matrixForDay(day),
    picks: picksForDay(day),
    medianTurns: last ? turns : turns + r.int(-1, 1),
    medianMinutes: last ? minutes : Math.round((minutes + r.range(-0.3, 0.3)) * 10) / 10,
    medianTokens: last ? tokens : Math.round((tokens + r.range(-1.5, 1.5)) * 10) / 10,
    ref: "main",
  };
}

/** Runs 383–412, newest first. */
export const RUNS: readonly Run[] = Array.from({ length: 30 }, (_, day) => nightly(29 - day));
export const LATEST_RUN = RUNS[0] as Run;
export const RUN_412_MATRIX = RUN_412;

export function getRun(id: number) {
  return RUNS.find((run) => run.id === id);
}

/** The next nightly run after the demo's "now": Oct 10, 02:00 UTC. */
export const NEXT_NIGHTLY = dayStart(30) + 2 * HOUR;

/** A run started from the demo ("Run now"): run 412's matrix with merged fixes applied. */
export function runFromState(id: number, startedAt: number, fixed: ReadonlySet<Cause>): Run {
  const fixes403 = fixed.has(F);
  return {
    id,
    startedAt,
    finishedAt: startedAt + 41 * MINUTE,
    matrix: withFixed(RUN_412, fixed),
    picks: fixes403 ? PICKS_AFTER_403_FIX : PICKS_412,
    medianTurns: fixes403 ? 12 : 14,
    medianMinutes: fixes403 ? 3.6 : 4.2,
    medianTokens: fixes403 ? 33.1 : 38.6,
    ref: "main",
  };
}

export function successRate(run: Pick<Run, "matrix">) {
  return passesFor(run.matrix) / TRIALS;
}

export function pickRate(run: Pick<Run, "picks">) {
  return vendorShare(run.picks).Postbox / (LAB_AGENTS.length * OPEN_PROMPTS_PER_AGENT);
}

// ─── Trials and transcripts ──────────────────────────────────────────────────────────────

export type Trial = {
  n: number;
  pass: boolean;
  cause?: Cause;
  kind: TranscriptKind;
  turns: number;
  tokens: number;
  seconds: number;
};

/** The five trials of a cell, in the order they ran. */
export function trialsFor(run: Run, agent: LabAgent, task: LabTask, fixed403 = false): Trial[] {
  const r = rng(hash(`${run.id}-${agent}-${task}`));
  const failures = run.matrix[agent][task];
  const outcomes: (Cause | undefined)[] = r.shuffle([...failures, ...Array.from({ length: TRIALS_PER_CELL - failures.length }, () => undefined)]);
  const trials: Trial[] = [];
  for (let n = 1; n <= TRIALS_PER_CELL; n++) {
    const cause = outcomes[n - 1];
    let kind: TranscriptKind = "pass";
    if (cause === "403-on-first-send") kind = r.chance(0.7) ? "403-switch" : "403-giveup";
    else if (cause === "deprecated-sdk-call") kind = "deprecated";
    else if (cause === "mcp-schema-mismatch") kind = "mcp";
    else if (cause === "other") kind = "other";
    // After the fix, the 403 still happens once, and the agent reads the scope and recovers.
    if (!cause && fixed403 && (task === "send" || task === "template" || task === "retry") && r.chance(0.6)) kind = "403-fixed";
    const steps = transcripts[kind].length;
    trials.push({
      n,
      pass: !cause,
      cause,
      kind,
      turns: steps + r.int(4, 9),
      tokens: Math.round(r.range(24, 58) * 10) / 10,
      seconds: r.int(140, 420),
    });
  }
  return trials;
}

/** A transcript with the task's file, prompt and outcome filled in. */
export function transcriptFor(kind: TranscriptKind, task: LabTask): TranscriptStep[] {
  const other = otherFailures[task] ?? otherFailures.domain;
  const fill = (text: string) =>
    text
      .replaceAll("{file}", taskFiles[task])
      .replaceAll("{prompt}", taskPrompts[task])
      .replaceAll("{done}", taskDone[task])
      .replaceAll("{doneSwitched}", taskDoneSwitched[task])
      .replaceAll("{topic}", other?.topic ?? "domains")
      .replaceAll("{otherError}", other?.error ?? "")
      .replaceAll("{otherReply}", other?.reply ?? "");
  return transcripts[kind].map((step) => ({ ...step, text: fill(step.text), out: step.out ? fill(step.out) : undefined }));
}

/** Of the 36 trials that hit the 403 in run 412, how many switched vendors. */
export function switchedVendors(run: Run) {
  let switched = 0;
  let total = 0;
  for (const agent of LAB_AGENTS) {
    for (const task of LAB_TASKS) {
      for (const trial of trialsFor(run, agent, task)) {
        if (trial.cause !== "403-on-first-send") continue;
        total++;
        if (trial.kind === "403-switch") switched++;
      }
    }
  }
  return { switched, total };
}

export const NIGHTLY_HOUR = 2;
export const RUN_DURATION = 41 * MINUTE;
export const ONE_DAY = DAY;
