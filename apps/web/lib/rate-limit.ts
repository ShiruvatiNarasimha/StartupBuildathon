// Best-effort, in-memory sliding-window limiter. Each server instance keeps its own window,
// so on serverless platforms the real limit is per instance. Swap for a shared store
// (e.g. Upstash or Vercel KV) if abuse becomes a problem.

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const MAX_KEYS = 5_000;

const hits = new Map<string, number[]>();

/** Records a hit for `key` and returns whether it is still within the limit. */
export function allowRequest(key: string, now = Date.now()) {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);

  // Keep memory bounded: drop the oldest keys first (Map preserves insertion order).
  if (hits.size > MAX_KEYS) {
    for (const oldest of hits.keys()) {
      hits.delete(oldest);
      if (hits.size <= MAX_KEYS) break;
    }
  }
  return true;
}
