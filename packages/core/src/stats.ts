import type { ConfidenceInterval } from "./types";

/**
 * Wilson score confidence interval for a binomial proportion (default 95%, z = 1.96).
 * Standard statistical rigor for small-N non-deterministic AI agent evaluations.
 */
export function wilsonInterval(successes: number, trials: number, z = 1.96): ConfidenceInterval {
  if (trials <= 0) {
    return { rate: 0, low: 0, high: 0, successes: 0, trials: 0 };
  }
  const clampedSuccesses = Math.max(0, Math.min(successes, trials));
  const p = clampedSuccesses / trials;
  const z2 = z * z;
  const denom = 1 + z2 / trials;
  const center = (p + z2 / (2 * trials)) / denom;
  const margin = (z * Math.sqrt((p * (1 - p) + z2 / (4 * trials)) / trials)) / denom;

  return {
    rate: round1(p * 100),
    low: round1(Math.max(0, center - margin) * 100),
    high: round1(Math.min(1, center + margin) * 100),
    successes: clampedSuccesses,
    trials,
  };
}

/**
 * Two-proportion z-test to check whether a fix lift clears sampling noise.
 */
export function evaluateLift(before: ConfidenceInterval, after: ConfidenceInterval) {
  const liftPts = round1(after.rate - before.rate);
  if (before.trials === 0 || after.trials === 0) {
    return { liftPts, zScore: 0, significant: false };
  }
  const pPool = (before.successes + after.successes) / (before.trials + after.trials);
  const se = Math.sqrt(pPool * (1 - pPool) * (1 / before.trials + 1 / after.trials));
  if (se === 0) {
    return { liftPts, zScore: liftPts === 0 ? 0 : Math.sign(liftPts) * 99, significant: liftPts !== 0 };
  }
  const p1 = before.successes / before.trials;
  const p2 = after.successes / after.trials;
  const zScore = round2((p2 - p1) / se);
  // One-sided alpha = 0.05 (z >= 1.645) or two-sided 0.10 for fast lab runs
  return {
    liftPts,
    zScore,
    significant: zScore >= 1.645,
  };
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0;
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
