"use client";

import { cn } from "@ledgerline/ui/lib/cn";
import { ArrowRight, Check, GitMerge, X } from "lucide-react";
import Link from "next/link";
import { demoCopy } from "@/content/demo/copy";
import { clusterCopy } from "@/content/demo/failures";
import { ACCOUNTS_BY_ID } from "@/lib/demo/accounts";
import { conf, int } from "@/lib/demo/format";
import { rowsForTask, type Req } from "@/lib/demo/live";
import { CLUSTER_BASE, stuckBy } from "@/lib/demo/model";
import { responseFor, signalsFor } from "@/lib/demo/requests";
import { useFeed, useFixStatus } from "@/lib/demo/store";
import { formatClock, formatDay, formatOffset } from "@/lib/demo/time";
import { useAccountStage } from "../accounts/use-account-stage";
import { IconButton, Label, StatusBadge } from "../ui/primitives";

const { live, common } = demoCopy;
const { detail } = live;

function Section({ title, sub, children, className }: { title: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-3 border-t border-hairline px-4 py-4 sm:px-5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[12px] font-medium text-fg">{title}</h3>
        {sub ? <Label>{sub}</Label> : null}
      </div>
      {children}
    </section>
  );
}

function AccountCard({ id }: { id: string }) {
  const account = ACCOUNTS_BY_ID.get(id);
  const stage = useAccountStage(id);
  if (!account) return null;
  return (
    <Link
      href={`/demo/accounts/${account.id}`}
      className="group flex items-center justify-between gap-3 rounded-control border border-hairline px-3 py-2.5 transition-colors duration-(--dur-micro) hover:border-hairline-strong"
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[13px] font-medium text-fg">{account.name}</span>
        <span className="font-mono text-[11px] text-fg-muted">
          {account.id} · {common.stages[stage.stage]} · {formatDay(account.signedUpAt)}
        </span>
      </span>
      <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 shrink-0 text-fg-muted transition-transform duration-(--dur-micro) group-hover:translate-x-0.5 group-hover:text-fg" />
    </Link>
  );
}

function ClusterCard({ req }: { req: Req }) {
  const cluster = CLUSTER_BASE.find((c) => c.id === (req.cause ?? req.recovered));
  const fixNumber = cluster ? clusterCopy[cluster.id].fix : "";
  const fix = useFixStatus(fixNumber);
  if (!cluster) return null;
  return (
    <div className="flex flex-col gap-2.5">
      <Link
        href={`/demo/failures/${cluster.id}`}
        className="group flex flex-col gap-1 rounded-control border border-mark/30 bg-mark/[0.035] px-3 py-2.5 transition-colors duration-(--dur-micro) hover:border-mark/50"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-medium text-fg">{cluster.label}</span>
          <ArrowRight aria-hidden strokeWidth={1.5} className="size-3.5 text-fg-muted transition-transform duration-(--dur-micro) group-hover:translate-x-0.5 group-hover:text-fg" />
        </span>
        <span className="text-[12px] text-fg-secondary">
          {cluster.pct}% of failed agent tasks · {int(stuckBy(cluster.id))} accounts blocked
        </span>
      </Link>
      {fix.exists ? (
        <Link href={`/demo/fixes/${fixNumber}`} className="flex items-center gap-2 text-[12px] text-fg-secondary transition-colors hover:text-fg">
          <GitMerge aria-hidden strokeWidth={1.5} className="size-3.5 text-fg" />
          {fix.status === "merged" ? demoCopy.overview.failure.merged(fixNumber) : demoCopy.overview.failure.ready(fixNumber)}
        </Link>
      ) : null}
    </div>
  );
}

/** Everything Opusgen knows about one request, and what it connects to. */
export function RequestDetail({ req, onClose, onSelect }: { req: Req; onClose?: () => void; onSelect?: (id: string) => void }) {
  const { rows } = useFeed();
  const task = rowsForTask(rows, req.task);
  const start = task[0]?.t ?? req.t;
  const signals = signalsFor(req);
  const [method, ...path] = req.action.split(" ");
  const failed = /^[45]/.test(req.status) || req.status === "error";

  return (
    <div className="flex flex-col">
      <div className="flex items-start gap-3 px-4 pt-4 pb-4 sm:px-5">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="flex min-w-0 items-center gap-2 font-mono text-[14px] text-fg">
            <span className="font-medium">{path.length ? method : ""}</span>
            <span className="truncate">{path.length ? path.join(" ") : req.action}</span>
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-fg-muted">
            <StatusBadge status={req.status} />
            <span>
              {formatDay(req.t)}, {formatClock(req.t, true)} {common.utc}
            </span>
            <span aria-hidden>·</span>
            <span>
              {req.latency} ms
            </span>
            <span aria-hidden>·</span>
            <span>{req.id}</span>
          </p>
        </div>
        {onClose ? (
          <IconButton onClick={onClose} aria-label={detail.close} className="-mt-1 -mr-1.5">
            <X aria-hidden strokeWidth={1.5} />
          </IconButton>
        ) : null}
      </div>

      {req.recovered ? (
        <p className="mx-4 mb-4 flex items-center gap-2 rounded-control bg-fg px-3 py-2 text-[12.5px] text-surface sm:mx-5">
          <Check aria-hidden strokeWidth={2} className="size-3.5" />
          {detail.recovered(clusterCopy[req.recovered === "other" ? "403-on-first-send" : req.recovered].fix)}
        </p>
      ) : null}

      <Section title={detail.identified} sub={common.methods[req.via]}>
        <div className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono text-[20px] leading-none text-fg">{req.agent === "mcp-client" ? common.unnamedMcp : req.agent}</span>
            <span className="font-mono text-[12px] text-fg-secondary tabular-nums">
              {detail.confidence} <span className="text-fg">{conf(req.conf)}</span>
            </span>
          </div>
          <span aria-hidden className="block h-1 overflow-hidden rounded-full bg-hairline">
            <span className="block h-full rounded-full bg-fg" style={{ width: `${req.conf * 100}%` }} />
          </span>
        </div>
        <ul className="flex flex-col">
          {signals.map((signal) => (
            <li key={signal.label} className="grid grid-cols-[112px_minmax(0,1fr)_16px] items-center gap-3 border-t border-hairline py-2 text-[12px]">
              <span className="text-fg-secondary">{signal.label}</span>
              <span className="truncate font-mono text-[11.5px] text-fg-body" title={signal.value}>
                {signal.value}
              </span>
              {signal.decisive ? <Check aria-label={detail.used} strokeWidth={2} className="size-3.5 text-fg" /> : <span />}
            </li>
          ))}
        </ul>
      </Section>

      <Section title={detail.response} sub={`${req.status}`}>
        <pre className={cn("overflow-x-auto rounded-control border px-3 py-2.5 font-mono text-[11.5px] leading-5 whitespace-pre-wrap", failed ? "border-mark/25 bg-mark/3 text-fg" : "border-hairline bg-sunken/50 text-fg-body")}>
          {responseFor(req)}
        </pre>
      </Section>

      {req.cause || req.recovered ? (
        <Section title={detail.cluster}>
          <ClusterCard req={req} />
        </Section>
      ) : null}

      <Section title={detail.task} sub={detail.taskSub}>
        <ol className="flex flex-col">
          {task.map((row) => {
            const current = row.id === req.id;
            return (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => onSelect?.(row.id)}
                  aria-current={current || undefined}
                  className={cn(
                    "grid w-full grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 rounded-[5px] px-2 py-1.5 text-left font-mono text-[11.5px] transition-colors duration-(--dur-micro)",
                    current ? "bg-fg/6 text-fg" : "text-fg-body hover:bg-fg/[0.035]",
                  )}
                >
                  <span className="text-fg-muted tabular-nums">{formatOffset(row.t - start)}</span>
                  <span className="truncate">{row.action}</span>
                  <StatusBadge status={row.status} />
                </button>
              </li>
            );
          })}
        </ol>
      </Section>

      <Section title={detail.account}>
        {req.account ? (
          <AccountCard id={req.account} />
        ) : (
          <p className="text-[12.5px] leading-5 text-fg-secondary">{req.created ? detail.created(req.created) : detail.noAccount}</p>
        )}
      </Section>
    </div>
  );
}
