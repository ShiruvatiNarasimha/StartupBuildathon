// Daily numbers behind the Overview, built from the generated accounts and the hero chart.
// At 30 days every figure equals the landing page's; 7 days is the same data, sliced.

import { ACCOUNTS } from "./accounts";
import { int, money, pct, signed } from "./format";
import { AGENTS, FUNNEL_AGENTS, HERO, HUMAN_SIGNUPS, MRR_BEFORE, MRR_BY_AGENT, SESSIONS, isFunnelAgent, type AgentId } from "./model";
import { allocate, rng } from "./rng";
import { DAYS, dayIndex, dayStart, formatDay } from "./time";

export type Range = "7d" | "30d";
export type MetricId = "sessions" | "share" | "fwc" | "mrr";
export const METRICS: readonly MetricId[] = ["sessions", "share", "fwc", "mrr"];

const zeros = () => Array.from({ length: DAYS }, () => 0);
const sum = (values: readonly number[], from = 0, to = values.length) => values.slice(from, to).reduce((s, v) => s + v, 0);
const bump = (values: number[] | undefined, index: number, by = 1) => {
  if (values) values[index] = (values[index] ?? 0) + by;
};

function build() {
  const signups = Object.fromEntries(FUNNEL_AGENTS.map((a) => [a, zeros()])) as Record<string, number[]>;
  const keys = Object.fromEntries(FUNNEL_AGENTS.map((a) => [a, zeros()])) as Record<string, number[]>;
  const working = Object.fromEntries(FUNNEL_AGENTS.map((a) => [a, zeros()])) as Record<string, number[]>;
  const paid = Object.fromEntries(FUNNEL_AGENTS.map((a) => [a, zeros()])) as Record<string, number[]>;
  const newMrr = zeros();

  for (const account of ACCOUNTS) {
    bump(signups[account.agent], dayIndex(account.signedUpAt));
    if (account.keyAt) {
      // Cohort by the day the key was made: of the keys made that day, how many ever worked.
      const day = dayIndex(account.keyAt);
      bump(keys[account.agent], day);
      if (account.firstCallAt) bump(working[account.agent], day);
    }
    if (account.paidAt) {
      bump(paid[account.agent], dayIndex(account.paidAt));
      bump(newMrr, dayIndex(account.paidAt), account.mrr);
    }
  }

  const r = rng(48_210);
  const sessions = Object.fromEntries(
    AGENTS.map((agent) => [agent, allocate(SESSIONS[agent], HERO.chart.agents.map((w) => w * r.range(0.9, 1.1)))]),
  ) as Record<AgentId, number[]>;

  const total = (table: Record<string, number[]>) => zeros().map((_, d) => FUNNEL_AGENTS.reduce((s, a) => s + (table[a]?.[d] ?? 0), 0));
  const mrr: number[] = [];
  let running = MRR_BEFORE;
  for (let d = 0; d < DAYS; d++) {
    running += newMrr[d] ?? 0;
    mrr.push(running);
  }

  return {
    sessions,
    sessionsTotal: zeros().map((_, d) => AGENTS.reduce((s, a) => s + (sessions[a][d] ?? 0), 0)),
    signups,
    keys,
    working,
    paid,
    agentSignups: total(signups),
    humanSignups: allocate(HUMAN_SIGNUPS, HERO.chart.humans),
    keysTotal: total(keys),
    workingTotal: total(working),
    mrr,
  };
}

export const DAILY = build();
export const DAY_LABELS = Array.from({ length: DAYS }, (_, d) => formatDay(dayStart(d)));

const span = (range: Range): [number, number] => (range === "7d" ? [DAYS - 7, DAYS] : [0, DAYS]);
const previous = (range: Range): [number, number] => (range === "7d" ? [DAYS - 14, DAYS - 7] : [0, 0]);

export type Kpi = { id: MetricId; label: string; value: string; delta: string; tone: "up" | "down"; spark: readonly number[] };

/** The four KPIs. At 30 days these are the hero's figures exactly. */
export function kpis(range: Range): Kpi[] {
  const [from, to] = span(range);
  const spark = {
    sessions: DAILY.sessionsTotal.slice(from, to),
    share: DAILY.agentSignups.slice(from, to).map((a, i) => a / (a + (DAILY.humanSignups[from + i] ?? 0) || 1)),
    fwc: rolling(DAILY.workingTotal.map((w, i) => w / (DAILY.keysTotal[i] || 1)), 3).slice(from, to),
    mrr: DAILY.mrr.slice(from, to),
  };
  if (range === "30d") {
    const ids: MetricId[] = ["sessions", "share", "fwc", "mrr"];
    return HERO.kpis.map((kpi, i) => {
      const id = ids[i] as MetricId;
      return { id, label: kpi.label, value: kpi.value, delta: kpi.delta, tone: kpi.tone as "up" | "down", spark: spark[id] };
    });
  }

  const [pFrom, pTo] = previous(range);
  const sessionsNow = sum(DAILY.sessionsTotal, from, to);
  const sessionsBefore = sum(DAILY.sessionsTotal, pFrom, pTo);
  const shareOf = (a: number, b: number) => (a + b ? a / (a + b) : 0);
  const shareNow = shareOf(sum(DAILY.agentSignups, from, to), sum(DAILY.humanSignups, from, to));
  const shareBefore = shareOf(sum(DAILY.agentSignups, pFrom, pTo), sum(DAILY.humanSignups, pFrom, pTo));
  const fwcNow = sum(DAILY.workingTotal, from, to) / (sum(DAILY.keysTotal, from, to) || 1);
  const fwcBefore = sum(DAILY.workingTotal, pFrom, pTo) / (sum(DAILY.keysTotal, pFrom, pTo) || 1);
  const mrrNow = DAILY.mrr[to - 1] ?? 0;
  const mrrBefore = DAILY.mrr[from - 1] ?? 0;
  const pts = (a: number, b: number) => Math.round((a - b) * 100);
  const labels = HERO.kpis.map((k) => k.label);

  return [
    {
      id: "sessions",
      label: labels[0] ?? "",
      value: int(sessionsNow),
      delta: `${signed(Math.round(((sessionsNow - sessionsBefore) / (sessionsBefore || 1)) * 100))}%`,
      tone: sessionsNow >= sessionsBefore ? "up" : "down",
      spark: spark.sessions,
    },
    {
      id: "share",
      label: labels[1] ?? "",
      value: pct(shareNow),
      delta: signed(pts(shareNow, shareBefore), " pts"),
      tone: shareNow >= shareBefore ? "up" : "down",
      spark: spark.share,
    },
    {
      id: "fwc",
      label: labels[2] ?? "",
      value: pct(fwcNow),
      delta: signed(pts(fwcNow, fwcBefore), " pts"),
      tone: fwcNow >= fwcBefore ? "up" : "down",
      spark: spark.fwc,
    },
    {
      id: "mrr",
      label: labels[3] ?? "",
      value: money(mrrNow),
      delta: `+${money(mrrNow - mrrBefore)}`,
      tone: "up",
      spark: spark.mrr,
    },
  ];
}

/** A centered rolling mean, so a 40-key day doesn't read as a trend. */
export function rolling(values: readonly number[], size: number) {
  const half = Math.floor(size / 2);
  return values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - half), Math.min(values.length, i + half + 1));
    return slice.reduce((s, v) => s + v, 0) / slice.length;
  });
}

export type ChartData = {
  labels: readonly string[];
  /** Day index of the first point, for placing annotations. */
  from: number;
  series: { id: string; label: string; values: readonly number[]; tone: "ink" | "grey"; area?: boolean }[];
  unit: "k" | "%" | "$";
};

export function chartFor(metric: MetricId, range: Range, legend: { agents: string; humans: string }): ChartData {
  const [from, to] = span(range);
  const labels = DAY_LABELS.slice(from, to);
  if (metric === "sessions") {
    return {
      labels,
      from,
      unit: "k",
      series: [
        { id: "humans", label: legend.humans, values: HERO.chart.humans.slice(from, to), tone: "grey" },
        { id: "agents", label: legend.agents, values: HERO.chart.agents.slice(from, to), tone: "ink", area: true },
      ],
    };
  }
  const k = kpis("30d").find((x) => x.id === metric);
  const full = metric === "share" ? kpis("30d")[1]?.spark : metric === "fwc" ? kpis("30d")[2]?.spark : DAILY.mrr;
  return {
    labels,
    from,
    unit: metric === "mrr" ? "$" : "%",
    series: [{ id: metric, label: k?.label ?? metric, values: (full ?? []).slice(from, to), tone: "ink", area: true }],
  };
}

export type AgentRow = {
  agent: AgentId;
  sessions: number;
  signups: number | null;
  keys: number | null;
  fwc: number | null;
  paid: number | null;
  mrr: number | null;
  spark: readonly number[];
};

/** One row per agent for the Overview table. Agents that start no accounts show sessions only. */
export function agentRows(range: Range): AgentRow[] {
  const [from, to] = span(range);
  return AGENTS.map((agent) => {
    const spark = DAILY.sessions[agent].slice(from, to);
    const sessions = sum(DAILY.sessions[agent], from, to);
    if (!isFunnelAgent(agent)) return { agent, sessions, signups: null, keys: null, fwc: null, paid: null, mrr: null, spark };
    const keys = sum(DAILY.keys[agent] ?? [], from, to);
    return {
      agent,
      sessions,
      signups: sum(DAILY.signups[agent] ?? [], from, to),
      keys,
      fwc: sum(DAILY.working[agent] ?? [], from, to) / (keys || 1),
      paid: sum(DAILY.paid[agent] ?? [], from, to),
      mrr: MRR_BY_AGENT[agent],
      spark,
    };
  });
}
