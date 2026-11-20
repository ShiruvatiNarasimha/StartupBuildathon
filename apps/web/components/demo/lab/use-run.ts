"use client";

import { useEffect, useState } from "react";
import { LAB_AGENTS, LAB_TASKS, RUNS, TRIALS, TRIALS_PER_CELL, type LabAgent, type Run } from "@/lib/demo/lab";
import type { LabTask } from "@/content/demo/lab";
import { RUN_SIM_MS, useDemo } from "@/lib/demo/store";

export type RunView = { run: Run; manual: boolean; running: boolean; progress: number };

/** Trials finish column by column, like the landing page's sweep: task by task, agent by agent. */
export function cellIndex(agent: LabAgent, task: LabTask) {
  return LAB_TASKS.indexOf(task) * LAB_AGENTS.length + LAB_AGENTS.indexOf(agent);
}

/** How many of a cell's trials have finished at `progress` (0–1). */
export function trialsDone(agent: LabAgent, task: LabTask, progress: number) {
  const completed = Math.floor(progress * TRIALS);
  return Math.max(0, Math.min(TRIALS_PER_CELL, completed - cellIndex(agent, task) * TRIALS_PER_CELL));
}

/** Every run, newest first: runs started in this session, then the nightly history. */
export function useRuns(): RunView[] {
  const { extraRuns, now } = useDemo();
  const anyRunning = extraRuns.some((run) => !run.done);
  const [, tick] = useState(0);

  useEffect(() => {
    if (!anyRunning) return;
    const timer = window.setInterval(() => tick((n) => n + 1), 250);
    return () => window.clearInterval(timer);
  }, [anyRunning]);

  const live = extraRuns.map((run) => ({
    run,
    manual: true,
    running: !run.done,
    progress: run.done ? 1 : Math.min(0.995, (now() - run.startedAt) / RUN_SIM_MS),
  }));
  return [...live, ...RUNS.map((run) => ({ run, manual: false, running: false, progress: 1 }))];
}

export function useRun(id: number): RunView | undefined {
  return useRuns().find((view) => view.run.id === id);
}
