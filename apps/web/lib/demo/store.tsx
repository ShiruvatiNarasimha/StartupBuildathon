"use client";

// What the visitor has done in the demo: fixes merged or drafted, lab runs started, guide steps
// seen. Kept for the browser session, so a refresh doesn't undo a merge. "Reset demo" clears it.

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useSyncExternalStore, type ReactNode } from "react";
import { demoCopy } from "@/content/demo/copy";
import { fixByCause, fixByNumber, fixes } from "@/content/demo/fixes";
import { LATEST_RUN, TRIALS, passesFor, runFromState, type Run } from "./lab";
import { liveFeed, type FeedSnapshot } from "./live";
import type { Cause } from "./model";
import { SECOND } from "./time";

export type GuideStep = "spot" | "cause" | "proof" | "ship";
export const GUIDE_STEPS: readonly GuideStep[] = ["spot", "cause", "proof", "ship"];

type FixState = { status: "open" | "merged"; openedAt: number; mergedAt?: number; rerunStartedAt?: number; reruns: number };
type RunState = { id: number; startedAt: number; fixed: Cause[]; done: boolean };

export type Toast = { id: number; title: string; body?: string; href?: string; action?: string };

type State = {
  fixes: Record<string, FixState>;
  runs: RunState[];
  guide: Record<GuideStep, boolean>;
  guideHidden: boolean;
  toasts: Toast[];
};

const initialState: State = {
  fixes: { "214": { status: "open", openedAt: fixByNumber.get("214")?.openedAt ?? 0, reruns: 0 } },
  runs: [],
  guide: { spot: false, cause: false, proof: false, ship: false },
  guideHidden: false,
  toasts: [],
};

type Action =
  | { type: "hydrate"; state: Partial<State> }
  | { type: "merge"; number: string; at: number }
  | { type: "draft"; number: string; at: number }
  | { type: "rerun"; number: string; at: number }
  | { type: "rerun-done"; number: string }
  | { type: "run"; run: RunState }
  | { type: "run-done"; id: number }
  | { type: "guide"; step: GuideStep }
  | { type: "guide-hidden"; hidden: boolean }
  | { type: "toast"; toast: Toast }
  | { type: "dismiss"; id: number }
  | { type: "reset" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return { ...state, ...action.state, toasts: [] };
    case "merge": {
      const fix = state.fixes[action.number];
      if (!fix || fix.status === "merged") return state;
      return { ...state, fixes: { ...state.fixes, [action.number]: { ...fix, status: "merged", mergedAt: action.at } } };
    }
    case "draft":
      if (state.fixes[action.number]) return state;
      return { ...state, fixes: { ...state.fixes, [action.number]: { status: "open", openedAt: action.at, reruns: 1 } } };
    case "rerun": {
      const fix = state.fixes[action.number];
      if (!fix) return state;
      return { ...state, fixes: { ...state.fixes, [action.number]: { ...fix, rerunStartedAt: action.at } } };
    }
    case "rerun-done": {
      const fix = state.fixes[action.number];
      if (!fix) return state;
      return { ...state, fixes: { ...state.fixes, [action.number]: { ...fix, rerunStartedAt: undefined, reruns: fix.reruns + 1 } } };
    }
    case "run":
      return { ...state, runs: [action.run, ...state.runs] };
    case "run-done":
      return { ...state, runs: state.runs.map((run) => (run.id === action.id ? { ...run, done: true } : run)) };
    case "guide":
      if (state.guide[action.step]) return state;
      return { ...state, guide: { ...state.guide, [action.step]: true } };
    case "guide-hidden":
      return { ...state, guideHidden: action.hidden };
    case "toast":
      return { ...state, toasts: [...state.toasts.slice(-2), action.toast] };
    case "dismiss":
      return { ...state, toasts: state.toasts.filter((toast) => toast.id !== action.id) };
    case "reset":
      return initialState;
  }
}

/** Simulated durations. A real nightly run takes about 40 minutes; the demo compresses it. */
export const RUN_SIM_MS = 16 * SECOND;
export const RERUN_SIM_MS = 7 * SECOND;

const STORAGE_KEY = "opusgen-demo-v1";
const T = demoCopy.toasts;

type DemoContextValue = {
  state: State;
  /** Causes whose fix is merged. */
  fixed: ReadonlySet<Cause>;
  /** Client-started lab runs, as full runs, newest first. */
  extraRuns: readonly (Run & { done: boolean })[];
  latestRun: Run;
  merge: (number: string) => void;
  draft: (cause: Cause) => string | undefined;
  rerun: (number: string) => void;
  startRun: () => number;
  markGuide: (step: GuideStep) => void;
  setGuideHidden: (hidden: boolean) => void;
  toast: (toast: Omit<Toast, "id">) => void;
  dismiss: (id: number) => void;
  reset: () => void;
  now: () => number;
};

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const feed = liveFeed();
  const hydrated = useRef(false);
  const toastId = useRef(0);

  // Restore the session's demo after the first paint, so server and client markup match.
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (saved) dispatch({ type: "hydrate", state: JSON.parse(saved) as Partial<State> });
    } catch {
      // Private windows and blocked storage just start fresh.
    }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      const persisted: Partial<State> = { fixes: state.fixes, runs: state.runs, guide: state.guide, guideHidden: state.guideHidden };
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Not persisting is fine: the demo still works for this page view.
    }
  }, [state]);

  const fixed = useMemo(() => {
    const set = new Set<Cause>();
    for (const [number, fix] of Object.entries(state.fixes)) {
      const cause = fixByNumber.get(number)?.cause;
      if (fix.status === "merged" && cause) set.add(cause);
    }
    return set;
  }, [state.fixes]);

  // The feed runs while the tab is visible, and knows which fixes are live.
  useEffect(() => feed.setFixed(fixed), [feed, fixed]);
  useEffect(() => {
    const update = () => (document.visibilityState === "visible" ? feed.start() : feed.stop());
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      document.removeEventListener("visibilitychange", update);
      feed.stop();
    };
  }, [feed]);

  const toast = useCallback((t: Omit<Toast, "id">) => dispatch({ type: "toast", toast: { ...t, id: ++toastId.current } }), []);
  const dismiss = useCallback((id: number) => dispatch({ type: "dismiss", id }), []);

  const extraRuns = useMemo(
    () => state.runs.map((run) => ({ ...runFromState(run.id, run.startedAt, new Set(run.fixed)), done: run.done })),
    [state.runs],
  );

  // Finish simulated runs and reruns on time, whichever page is open.
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });
  useEffect(() => {
    const busy = state.runs.some((run) => !run.done) || Object.values(state.fixes).some((fix) => fix.rerunStartedAt);
    if (!busy) return;
    const timer = window.setInterval(() => {
      const now = feed.now();
      const current = stateRef.current;
      for (const run of current.runs) {
        if (run.done || now - run.startedAt < RUN_SIM_MS) continue;
        dispatch({ type: "run-done", id: run.id });
        const passed = passesFor(runFromState(run.id, run.startedAt, new Set(run.fixed)).matrix);
        toast({ title: T.runDone(run.id), body: T.runDoneBody(Math.round((passed / TRIALS) * 100), passed), href: `/demo/lab/${run.id}`, action: T.openRun });
        if (run.fixed.includes("403-on-first-send")) dispatch({ type: "guide", step: "ship" });
      }
      for (const [number, fix] of Object.entries(current.fixes)) {
        if (!fix.rerunStartedAt || now - fix.rerunStartedAt < RERUN_SIM_MS) continue;
        dispatch({ type: "rerun-done", number });
        toast({ title: T.rerunDone(number), body: T.rerunDoneBody, href: `/demo/fixes/${number}` });
      }
    }, 400);
    return () => window.clearInterval(timer);
  }, [state.runs, state.fixes, feed, toast]);

  const value = useMemo<DemoContextValue>(() => {
    const latestRun = extraRuns.find((run) => run.done) ?? LATEST_RUN;
    return {
      state,
      fixed,
      extraRuns,
      latestRun,
      now: () => feed.now(),
      merge: (number) => {
        dispatch({ type: "merge", number, at: feed.now() });
        const cause = fixByNumber.get(number)?.cause;
        toast({ title: T.merged(number), body: cause === "403-on-first-send" ? T.merged403 : T.mergedOther, href: "/demo/live", action: T.openStream });
      },
      draft: (cause) => {
        const fix = fixByCause.get(cause);
        if (!fix) return undefined;
        dispatch({ type: "draft", number: fix.number, at: feed.now() });
        toast({ title: T.drafted(fix.number), body: T.draftedBody, href: `/demo/fixes/${fix.number}` });
        return fix.number;
      },
      rerun: (number) => dispatch({ type: "rerun", number, at: feed.now() }),
      startRun: () => {
        const id = Math.max(LATEST_RUN.id, ...state.runs.map((run) => run.id)) + 1;
        dispatch({ type: "run", run: { id, startedAt: feed.now(), fixed: [...fixed], done: false } });
        toast({ title: T.runStarted(id), body: T.runStartedBody, href: `/demo/lab/${id}`, action: T.openRun });
        return id;
      },
      markGuide: (step) => dispatch({ type: "guide", step }),
      setGuideHidden: (hidden) => dispatch({ type: "guide-hidden", hidden }),
      toast,
      dismiss,
      reset: () => {
        dispatch({ type: "reset" });
        feed.reset();
        toast({ title: T.reset, body: T.resetBody });
        try {
          window.sessionStorage.removeItem(STORAGE_KEY);
        } catch {
          // Nothing stored, nothing to clear.
        }
      },
    };
  }, [state, fixed, extraRuns, feed, toast, dismiss]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}


export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("useDemo must be used inside <DemoProvider>");
  return value;
}

/** The live feed's rows and recoveries. Server render and hydration see the backlog only. */
export function useFeed(): FeedSnapshot {
  const feed = liveFeed();
  return useSyncExternalStore(feed.subscribe, feed.getSnapshot, feed.getServerSnapshot);
}

/** Status of a fix pull request, combining its history with what the visitor did. */
export function useFixStatus(number: string) {
  const { state } = useDemo();
  const copy = fixByNumber.get(number);
  const live = state.fixes[number];
  if (live) return { ...live, exists: true as const };
  if (copy && copy.status !== "draft") return { status: copy.status, openedAt: copy.openedAt, mergedAt: copy.closedAt, reruns: 0, exists: true as const };
  return { status: "draft" as const, openedAt: 0, reruns: 0, exists: false as const };
}

/** Every fix that exists right now, newest first. */
export function useFixList() {
  const { state } = useDemo();
  return fixes
    .filter((fix) => fix.status !== "draft" || state.fixes[fix.number])
    .map((fix) => {
      const live = state.fixes[fix.number];
      const status = live ? live.status : fix.status;
      return { ...fix, status, openedAt: live?.openedAt ?? fix.openedAt, closedAt: live?.mergedAt ?? fix.closedAt };
    })
    .sort((a, b) => b.openedAt - a.openedAt);
}
