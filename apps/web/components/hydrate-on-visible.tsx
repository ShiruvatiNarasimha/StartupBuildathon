"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { estimateStyle, type Estimate } from "@/lib/estimate";
import { cn } from "@ledgerline/ui/lib/cn";

const HYDRATE_ALL = "ledgerline:hydrate-all";
const noop = () => () => {};
// Named, visible fields only: the server HTML has hidden inputs (for no-JS forms) that the
// client render does not, so positions differ between the two.
const FIELDS = "input[name]:not([type=hidden]), select[name], textarea[name]";
// Safari has no requestIdleCallback; the DOM types assume it always exists.
const idleCallback = () => (typeof window !== "undefined" ? (window.requestIdleCallback as typeof window.requestIdleCallback | undefined) : undefined);
const FOCUSABLE = "a[href], button, input:not([type=hidden]), select, textarea, [tabindex]";

type Snapshot = { values: [name: string, value: string][]; focusIndex: number };

/** What a visitor may already have done to the server HTML: typed values and focus. */
function capture(root: HTMLElement): Snapshot {
  const values = [...root.querySelectorAll<HTMLInputElement>(FIELDS)].map((field) => [field.name, field.value] as [string, string]);
  const focusIndex = [...root.querySelectorAll(FOCUSABLE)].findIndex((el) => el === document.activeElement);
  return { values, focusIndex };
}

function restore(root: HTMLElement, snapshot: Snapshot) {
  const values = new Map(snapshot.values);
  root.querySelectorAll<HTMLInputElement>(FIELDS).forEach((field) => {
    const value = values.get(field.name);
    if (value) field.value = value;
  });
  if (snapshot.focusIndex >= 0) root.querySelectorAll<HTMLElement>(FOCUSABLE)[snapshot.focusIndex]?.focus({ preventScroll: true });
}

type HydrateOnVisibleProps = {
  children: ReactNode;
  /** "visible": about one screen away (below the fold). "idle": once the browser is idle (above the fold). */
  when?: "visible" | "idle";
  /** Skip rendering work while off screen. For below-the-fold sections. */
  deferRender?: boolean;
  /**
   * Estimated height in px while not yet rendered (content-visibility), as [phone, desktop].
   * A close guess keeps anchored scrolls (Agent View, nav links) from landing off target.
   */
  estimate?: Estimate;
  className?: string;
};

/**
 * Server-renders its children, but on the client leaves that HTML untouched (no hydration work)
 * until it is needed, then renders the children for real.
 *
 * Until then the markup is fully visible and readable, and its links and no-JS form work; only
 * client behavior waits. Typed values and focus carry over. Any interaction wakes it, and the
 * first Tab press anywhere wakes every deferred section, so keyboard users never wait.
 */
export function HydrateOnVisible({ children, when = "visible", deferRender = true, estimate, className }: HydrateOnVisibleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const snapshot = useRef<Snapshot | null>(null);
  // False on the server and during hydration, true for client-side mounts (e.g. leaving Agent View).
  const mountedOnClient = useSyncExternalStore(noop, () => true, () => false);
  // Server: render the children. Hydration: start dormant and keep the server HTML as-is.
  // Client-side mount: there is no server HTML to keep, so render straight away.
  const [ready, setReady] = useState(() => typeof window === "undefined" || mountedOnClient);

  useEffect(() => {
    if (ready) return;
    const el = ref.current;
    if (!el) return;
    const wake = () => {
      snapshot.current ??= capture(el);
      // Commit in the same task as the snapshot. A scheduled render would leave a gap in which
      // typing lands in server HTML that is about to be replaced, and the restore would then
      // write back the older snapshot.
      flushSync(() => setReady(true));
    };

    let observer: IntersectionObserver | undefined;
    let idle: number | undefined;
    if (when === "idle") {
      const ric = idleCallback();
      idle = ric ? ric(wake, { timeout: 3000 }) : window.setTimeout(wake, 1500);
    } else if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && wake(), { rootMargin: "100% 0px" });
      observer.observe(el);
    } else {
      wake();
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Tab") window.dispatchEvent(new Event(HYDRATE_ALL));
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(HYDRATE_ALL, wake);
    el.addEventListener("pointerdown", wake);
    el.addEventListener("focusin", wake);
    return () => {
      observer?.disconnect();
      if (idle !== undefined) {
        if (idleCallback()) window.cancelIdleCallback(idle);
        else window.clearTimeout(idle);
      }
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(HYDRATE_ALL, wake);
      el.removeEventListener("pointerdown", wake);
      el.removeEventListener("focusin", wake);
    };
  }, [ready, when]);

  useLayoutEffect(() => {
    if (!ready || !snapshot.current || !ref.current) return;
    restore(ref.current, snapshot.current);
    snapshot.current = null;
  }, [ready]);

  const classes = cn(deferRender && "defer-render", className);
  const style = estimateStyle(estimate);
  if (!ready) {
    // Same element as the server rendered; React leaves innerHTML it isn't given alone.
    return <div ref={ref} className={classes} style={style} dangerouslySetInnerHTML={{ __html: "" }} suppressHydrationWarning />;
  }
  return (
    <div ref={ref} className={classes} style={style}>
      {children}
    </div>
  );
}
