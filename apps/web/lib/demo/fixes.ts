// What a fix pull request proves. Open and drafted fixes are measured against run 412 with
// whatever is already merged applied, so the numbers stay true whatever order fixes merge in.
// With nothing merged, #214 shows the landing page's 72% → 90%.

import type { FixCopy } from "@/content/demo/fixes";
import { LAB_AGENTS, RUN_412_MATRIX, TRIALS, TRIALS_PER_CELL, LAB_TASKS, passesFor, withFixed, type LabAgent } from "./lab";
import type { Cause } from "./model";

export type Lift = {
  before: number;
  after: number;
  /** Preview runs and how many passed. */
  runs: number;
  passed: number;
  byAgent: { agent: LabAgent; before: number; after: number }[];
};

const perAgentTrials = LAB_TASKS.length * TRIALS_PER_CELL;

export function liftFor(fix: FixCopy, merged: ReadonlySet<Cause>): Lift {
  if (!fix.cause || fix.status === "merged" || fix.status === "closed") {
    const before = fix.before ?? 0;
    const after = fix.after ?? 0;
    return { before, after, runs: fix.previewRuns, passed: Math.round((after / 100) * fix.previewRuns), byAgent: [] };
  }
  const others = new Set([...merged].filter((c) => c !== fix.cause));
  const main = withFixed(RUN_412_MATRIX, others);
  const preview = withFixed(RUN_412_MATRIX, new Set([...others, fix.cause]));
  const before = Math.round((passesFor(main) / TRIALS) * 100);
  const after = Math.round((passesFor(preview) / TRIALS) * 100);
  return {
    before,
    after,
    runs: fix.previewRuns,
    passed: Math.round((after / 100) * fix.previewRuns),
    byAgent: LAB_AGENTS.map((agent) => ({
      agent,
      before: Math.round((passesFor(main, agent) / perAgentTrials) * 100),
      after: Math.round((passesFor(preview, agent) / perAgentTrials) * 100),
    })),
  };
}
