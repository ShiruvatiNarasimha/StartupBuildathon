"use client";

import { Button } from "@ledgerline/ui/button";
import { cn } from "@ledgerline/ui/lib/cn";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useActionState, useEffect, useRef } from "react";
import { requestReport, type ReportFormState } from "@/app/actions/request-report";
import { landing } from "@/content/landing";
import { dur, ease, transition } from "@/lib/motion";
import { SmartLink } from "./smart-link";

const { getReport } = landing;
const { fields } = getReport;

const FIELD = cn(
  "h-12 w-full rounded-control border bg-surface px-4 text-base text-fg placeholder:text-fg-muted",
  "transition-colors duration-(--dur-micro) hover:border-fg/40",
  "aria-invalid:border-signal",
);
const LABEL = "font-mono text-xs text-fg-secondary";
const ERROR = "text-sm text-accent";

const initialState: ReportFormState = { status: "idle" };

/** The brand's funnel, drawn in once with a path-length animation. */
function FunnelMark() {
  return (
    <svg viewBox="0 0 28 24" className="h-10 w-auto" aria-hidden>
      <m.path
        d="M2 3H26M6 9H22M10 15H18M13 21H15"
        fill="none"
        className="stroke-signal"
        strokeWidth={3}
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: dur.reveal, ease: ease.out, delay: 0.1 }}
      />
    </svg>
  );
}

function PendingDots() {
  return (
    <span aria-hidden className="inline-flex font-mono">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="motion-safe:animate-[pulse-dot_900ms_ease-in-out_infinite]"
          style={{ animationDelay: `${i * 150}ms` }}
        >
          .
        </span>
      ))}
    </span>
  );
}

export function GetReportForm() {
  const [state, formAction, pending] = useActionState(requestReport, initialState);
  const form = useRef<HTMLFormElement>(null);
  const errors = state.fieldErrors ?? {};

  // After a failed submit, move focus to the first field that needs attention.
  useEffect(() => {
    if (state.status !== "invalid") return;
    form.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
  }, [state]);

  const describedBy = (field: keyof typeof errors) => (errors[field] ? `report-${field}-error` : undefined);

  return (
    <m.div layout transition={transition.base} className="overflow-hidden rounded-panel border border-hairline bg-raised">
      <AnimatePresence mode="wait" initial={false}>
        {state.status === "success" ? (
          <m.div
            key="success"
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={transition.base}
            role="status"
            className="flex flex-col items-start gap-5 p-6 sm:p-8"
          >
            <FunnelMark />
            <p className="type-h3 text-fg">{getReport.success.title}</p>
            <p className="type-body text-fg-secondary">{getReport.success.body}</p>
            {state.reportId ? (
              <Button asChild size="lg">
                <a href={`/reports/${state.reportId}`}>Watch your live Agent Report</a>
              </Button>
            ) : null}
          </m.div>
        ) : (
          <m.form
            key="form"
            ref={form}
            layout
            action={formAction}
            noValidate
            exit={{ opacity: 0, transition: { duration: dur.micro } }}
            className="flex flex-col gap-6 p-6 sm:p-8"
          >
            <div className="flex flex-col gap-2">
              <label htmlFor="report-email" className={LABEL}>
                {fields.email.label}
              </label>
              <input
                id="report-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder={fields.email.placeholder}
                defaultValue={state.values?.email}
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={describedBy("email")}
                className={cn(FIELD, errors.email ? "border-signal" : "border-hairline-strong")}
              />
              {errors.email ? (
                <p id="report-email-error" className={ERROR}>
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="report-url" className={LABEL}>
                {fields.url.label}
              </label>
              <input
                id="report-url"
                name="url"
                type="url"
                inputMode="url"
                required
                autoComplete="url"
                placeholder={fields.url.placeholder}
                defaultValue={state.values?.url}
                aria-invalid={errors.url ? true : undefined}
                aria-describedby={describedBy("url")}
                className={cn(FIELD, errors.url ? "border-signal" : "border-hairline-strong")}
              />
              {errors.url ? (
                <p id="report-url-error" className={ERROR}>
                  {errors.url}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="report-category" className={LABEL}>
                {fields.category.label}
              </label>
              <div className="relative">
                <select
                  id="report-category"
                  name="category"
                  required
                  defaultValue={state.values?.category ?? ""}
                  aria-invalid={errors.category ? true : undefined}
                  aria-describedby={describedBy("category")}
                  className={cn(FIELD, "appearance-none pr-10", errors.category ? "border-signal" : "border-hairline-strong")}
                >
                  <option value="" disabled>
                    {fields.category.placeholder}
                  </option>
                  {fields.category.options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden
                  strokeWidth={1.5}
                  className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-fg-secondary"
                />
              </div>
              {errors.category ? (
                <p id="report-category-error" className={ERROR}>
                  {errors.category}
                </p>
              ) : null}
            </div>

            {/* Honeypot: invisible to people, tempting to bots. */}
            <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="report-website">{fields.honeypot.label}</label>
              <input id="report-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
            </div>

            <Button type="submit" size="lg" className="w-full" aria-disabled={pending || undefined}>
              {pending ? (
                <>
                  {getReport.pending}
                  <PendingDots />
                </>
              ) : (
                getReport.submit
              )}
            </Button>

            {/* Errors and outcomes are announced here. */}
            <p aria-live="polite" className={cn(ERROR, !state.message && "sr-only")}>
              {state.status === "invalid" || state.status === "error" ? state.message : ""}
            </p>

            <p className="text-sm leading-6 text-fg-muted">
              {getReport.legal.before}
              <SmartLink href={getReport.legal.href} className="text-fg underline underline-offset-4">
                {getReport.legal.link}
              </SmartLink>
              {getReport.legal.after}
            </p>
          </m.form>
        )}
      </AnimatePresence>
    </m.div>
  );
}
