// The demo workspace is a snapshot. Postbox connected Opusgen on Sep 10, 2026, and the data
// runs to Oct 9, 2026 at 14:03:09 UTC, the moment the landing page's hero stream shows. The live
// stream keeps the clock moving from there. Everything is formatted in UTC, so the server and
// every browser print the same strings.

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** Day 0 of the dataset: Sep 10, 2026, 00:00 UTC. */
export const START = Date.UTC(2026, 8, 10);
export const DAYS = 30;
/** "Now" in the demo: the newest row of the hero's live stream. */
export const NOW = Date.UTC(2026, 9, 9, 14, 3, 9);
/** Live activity before NOW is hand-written from here (see content/demo/backlog.ts). */
export const BACKLOG_START = Date.UTC(2026, 9, 9, 14, 0, 0);

export const dayStart = (index: number) => START + index * DAY;
export const dayIndex = (ms: number) => Math.floor((ms - START) / DAY);
export const at = (month: number, day: number, h = 0, m = 0, s = 0) => Date.UTC(2026, month - 1, day, h, m, s);

const pad = (n: number, width = 2) => String(n).padStart(width, "0");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Sep 10" */
export function formatDay(ms: number) {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/** "14:02:19", or "14:02:19.233" with milliseconds. */
export function formatClock(ms: number, withMs = false) {
  const d = new Date(ms);
  const base = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  return withMs ? `${base}.${pad(d.getUTCMilliseconds(), 3)}` : base;
}

/** "14:02" */
export function formatHm(ms: number) {
  const d = new Date(ms);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** "Oct 9, 14:02" */
export function formatDateTime(ms: number) {
  return `${formatDay(ms)}, ${formatHm(ms)}`;
}

/** "4 min ago", "3 h ago", "Yesterday", "6 days ago", then the date. Relative to the demo clock. */
export function formatAgo(ms: number, now = NOW) {
  const diff = Math.max(0, now - ms);
  if (diff < 10 * SECOND) return "just now";
  if (diff < MINUTE) return `${Math.floor(diff / SECOND)} s ago`;
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)} min ago`;
  const days = dayIndex(now) - dayIndex(ms);
  if (days === 0) return `${Math.floor(diff / HOUR)} h ago`;
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDay(ms);
}

/** "4 min 12 s", "38 s", "1 h 4 min" */
export function formatDuration(ms: number) {
  const s = Math.round(ms / SECOND);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return s % 60 ? `${m} min ${s % 60} s` : `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

/** "+0:41" style offsets inside a task. */
export function formatOffset(ms: number) {
  const s = Math.max(0, Math.round(ms / SECOND));
  return `+${Math.floor(s / 60)}:${pad(s % 60)}`;
}
