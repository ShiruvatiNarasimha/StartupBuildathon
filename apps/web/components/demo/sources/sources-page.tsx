"use client";

import { CopyButton } from "@ledgerline/ui/copy-button";
import { cn } from "@ledgerline/ui/lib/cn";
import { Switch } from "@ledgerline/ui/switch";
import { Check, Minus } from "lucide-react";
import { useId, useState } from "react";
import { demoCopy } from "@/content/demo/copy";
import { sourcesCopy } from "@/content/demo/copy-insights";
import { landing } from "@/content/landing";
import { Inline } from "@/lib/inline";
import { int } from "@/lib/demo/format";
import { HERO, type Surface } from "@/lib/demo/model";
import { allocate } from "@/lib/demo/rng";
import { useDemo, useFeed } from "@/lib/demo/store";
import { formatAgo } from "@/lib/demo/time";
import { DemoPage, PageTitle } from "../ui/page";
import { Panel, PanelHeader } from "../ui/panel";
import { Label } from "../ui/primitives";

const copy = sourcesCopy;
const { common } = demoCopy;
const snippet = landing.install.tabs[0];
// Every request the four sources saw in 30 days, agents and humans: the hero chart's two series.
const TOTAL = Math.round((HERO.chart.agents.reduce((s, v) => s + v, 0) + HERO.chart.humans.reduce((s, v) => s + v, 0)) * 1000);
const COUNTS = allocate(TOTAL, copy.table.rows.map((row) => row.weight));

function SettingRow({ label, note, checked, onChange }: { label: string; note: string; checked: boolean; onChange: (value: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-6 border-t border-hairline py-3.5 first:border-t-0">
      <label htmlFor={id} className="flex flex-col gap-0.5">
        <span className="text-[13px] text-fg">{label}</span>
        <span className="text-[12px] text-fg-secondary">{note}</span>
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} className="mt-0.5" />
    </div>
  );
}

export function SourcesPage() {
  const feed = useFeed();
  const { toast } = useDemo();
  const [threshold, setThreshold] = useState(0.8);
  const [signatures, setSignatures] = useState(true);
  const [unnamed, setUnnamed] = useState(true);
  const [alerts, setAlerts] = useState<Record<string, boolean>>(Object.fromEntries(copy.alerts.items.map((a) => [a.id, a.on])));
  const saved = () => toast({ title: copy.identify.saved });
  const last = (surface: Surface) => feed.rows.find((row) => (surface === "signup" ? row.surface === "signup" || row.surface === "billing" : row.surface === surface))?.t;

  return (
    <DemoPage crumbs={[{ label: copy.title }]}>
      <PageTitle title={copy.title} sub={copy.sub} />

      <div className="flex flex-col gap-4">
        <Panel aria-labelledby="sources-title">
          <PanelHeader id="sources-title" title={copy.table.title} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-[13px]">
              <thead>
                <tr className="h-9 border-b border-hairline bg-sunken/50 font-mono text-[11px] text-fg-muted">
                  <th scope="col" className="px-4 text-left font-normal sm:px-5">{copy.table.columns.source}</th>
                  <th scope="col" className="px-3 text-left font-normal">{copy.table.columns.via}</th>
                  <th scope="col" className="px-3 text-right font-normal">{copy.table.columns.events}</th>
                  <th scope="col" className="px-3 text-left font-normal">{copy.table.columns.last}</th>
                  <th scope="col" className="px-4 text-left font-normal sm:px-5">{copy.table.columns.status}</th>
                </tr>
              </thead>
              <tbody>
                {copy.table.rows.map((row, i) => {
                  const t = last(row.id as Surface);
                  return (
                    <tr key={row.id} className="h-14 border-b border-hairline last:border-b-0">
                      <th scope="row" className="px-4 text-left font-normal sm:px-5">
                        <span className="flex flex-col gap-0.5">
                          <span className="text-[13px] font-medium text-fg">{row.name}</span>
                          <span className="font-mono text-[11px] text-fg-muted">{row.where}</span>
                        </span>
                      </th>
                      <td className="px-3 font-mono text-[12px] text-fg-body">{row.via}</td>
                      <td className="px-3 text-right font-mono text-[12.5px] text-fg tabular-nums">{int(COUNTS[i] ?? 0)}</td>
                      <td className="px-3 font-mono text-[12px] text-fg-secondary">{t ? formatAgo(t, feed.clock) : common.noValue}</td>
                      <td className="px-4 sm:px-5">
                        <span className="inline-flex items-center gap-1.5 text-[12.5px] text-fg">
                          <span aria-hidden className="size-1.5 rounded-full bg-fg" />
                          {copy.table.healthy}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="grid gap-4 xl:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-4 xl:col-span-7">
            <Panel aria-labelledby="install-title">
              <PanelHeader id="install-title" title={copy.install.title} sub={copy.install.sub}>
                <CopyButton text={snippet?.code ?? ""} label={copy.install.copy} copiedLabel={copy.install.copied} className="-my-1 size-8" />
              </PanelHeader>
              <pre className="overflow-x-auto bg-sunken/40 px-4 py-4 font-mono text-[12.5px] leading-6 text-fg sm:px-5">{snippet?.code}</pre>
            </Panel>

            <Panel aria-labelledby="privacy-title">
              <PanelHeader id="privacy-title" title={copy.privacy.title} />
              <div className="grid sm:grid-cols-2">
                {[copy.privacy.sees, copy.privacy.never].map((group, g) => (
                  <div key={group.label} className={cn("flex flex-col gap-3 p-4 sm:p-5", g === 1 && "border-t border-hairline sm:border-t-0 sm:border-l")}>
                    <Label>{group.label}</Label>
                    <ul className="flex flex-col gap-2.5">
                      {group.items.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-[13px] leading-5 text-fg-body">
                          {g === 0 ? (
                            <Check aria-hidden strokeWidth={2} className="mt-0.5 size-3.5 shrink-0 text-fg" />
                          ) : (
                            <Minus aria-hidden strokeWidth={2} className="mt-0.5 size-3.5 shrink-0 text-fg-muted" />
                          )}
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Panel>
          </div>

          <div className="flex min-w-0 flex-col gap-4 xl:col-span-5">
            <Panel aria-labelledby="identify-title">
              <PanelHeader id="identify-title" title={copy.identify.title} />
              <div className="flex flex-col px-4 sm:px-5">
                <div className="flex flex-col gap-2.5 py-3.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor="threshold" className="text-[13px] text-fg">
                      {copy.identify.threshold}
                    </label>
                    <span className="font-mono text-[12.5px] text-fg tabular-nums">{threshold.toFixed(2)}</span>
                  </div>
                  <input
                    id="threshold"
                    type="range"
                    min={0.5}
                    max={0.99}
                    step={0.01}
                    value={threshold}
                    onChange={(event) => setThreshold(Number(event.target.value))}
                    onPointerUp={saved}
                    onKeyUp={(event) => (event.key.startsWith("Arrow") ? saved() : undefined)}
                    className="h-1 w-full cursor-pointer appearance-none rounded-full bg-hairline accent-fg [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-fg"
                  />
                  <p className="text-[12px] text-fg-secondary">{copy.identify.thresholdNote}</p>
                </div>
                <SettingRow
                  label={copy.identify.signatures}
                  note={copy.identify.signaturesNote}
                  checked={signatures}
                  onChange={(v) => {
                    setSignatures(v);
                    saved();
                  }}
                />
                <SettingRow
                  label={copy.identify.unnamed}
                  note={copy.identify.unnamedNote}
                  checked={unnamed}
                  onChange={(v) => {
                    setUnnamed(v);
                    saved();
                  }}
                />
              </div>
            </Panel>

            <Panel aria-labelledby="alerts-title">
              <PanelHeader id="alerts-title" title={copy.alerts.title} sub={copy.alerts.destination} />
              <div className="flex flex-col px-4 sm:px-5">
                {copy.alerts.items.map((item) => (
                  <SettingRow
                    key={item.id}
                    label={item.label}
                    note=""
                    checked={alerts[item.id] ?? false}
                    onChange={(v) => {
                      setAlerts((current) => ({ ...current, [item.id]: v }));
                      saved();
                    }}
                  />
                ))}
              </div>
              {copy.alerts.last ? (
                <div className="border-t border-hairline p-4 sm:p-5">
                  <Label className="mb-2">{copy.alerts.lastTitle}</Label>
                  <div data-surface="ink" className="flex flex-col gap-1 rounded-card bg-surface px-4 py-3 text-fg-body">
                    <p className="flex items-center justify-between font-mono text-[11px] text-fg-secondary">
                      <span>{copy.alerts.last.kind}</span>
                      <span>
                        {copy.alerts.lastDate}, {copy.alerts.last.time}
                      </span>
                    </p>
                    <p className="text-[13px] text-fg">
                      <Inline text={copy.alerts.last.text} />
                    </p>
                  </div>
                </div>
              ) : null}
            </Panel>
          </div>
        </div>
      </div>
    </DemoPage>
  );
}
