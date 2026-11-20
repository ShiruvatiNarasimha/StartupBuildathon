"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { landing, type SectionId } from "@/content/landing";

export type View = "human" | "agent";

type SetViewOptions = {
  /** Open the new view at its top instead of at the section currently on screen. */
  toTop?: boolean;
};

type AgentViewContextValue = {
  view: View;
  setView: (view: View, options?: SetViewOptions) => void;
  /** How many times the view has switched; 0 on first render. */
  switches: number;
};

const AgentViewContext = createContext<AgentViewContextValue | null>(null);

export function useAgentView() {
  const value = useContext(AgentViewContext);
  if (!value) throw new Error("useAgentView must be used inside AgentViewProvider");
  return value;
}

const NAV_OFFSET = 100;

/** The section (human view) or Markdown section (agent view) currently at the top of the screen. */
function sectionAtTop(view: View): SectionId | null {
  const selector = view === "human" ? "main section[id], footer[id]" : "[data-md-section]";
  let current: SectionId | null = null;
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    if (el.getBoundingClientRect().top > NAV_OFFSET) break;
    current = (view === "human" ? el.id : el.dataset.mdSection) as SectionId;
  }
  return current;
}

function scrollToSection(view: View, id: SectionId | null) {
  const target = id ? document.getElementById(view === "human" ? id : `md-${id}`) : null;
  if (target) target.scrollIntoView({ block: "start", behavior: "instant" });
  else window.scrollTo({ top: 0, behavior: "instant" });
}

const SETTLE_MS = 2000;
const SCROLL_EVENTS = ["wheel", "touchmove", "keydown"] as const;
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

/** True when an event means the visitor is scrolling on their own (not working the toggle). */
function isUserScroll(event: Event) {
  if (!(event instanceof KeyboardEvent)) return true;
  const target = event.target instanceof Element ? event.target : null;
  return SCROLL_KEYS.has(event.key) && !target?.closest("[role='radiogroup'], input, textarea, select, [contenteditable]");
}

/** Calls `onScroll` the first time the visitor scrolls on their own. Returns an unsubscribe. */
function onUserScroll(onScroll: () => void) {
  const handler = (event: Event) => {
    if (isUserScroll(event)) onScroll();
  };
  for (const type of SCROLL_EVENTS) window.addEventListener(type, handler, { passive: true });
  return () => {
    for (const type of SCROLL_EVENTS) window.removeEventListener(type, handler);
  };
}

let stopAnchoring: (() => void) | null = null;

/**
 * Sections that mount for the first time after a switch can load their client code a beat
 * later and change size. Keep the target anchored while the layout settles, until the visitor
 * scrolls on their own or switches again.
 */
function keepAnchored(view: View, id: SectionId | null) {
  stopAnchoring?.();
  if (!id || !("ResizeObserver" in window)) return;
  const observer = new ResizeObserver(() => {
    const target = document.getElementById(view === "human" ? id : `md-${id}`);
    target?.scrollIntoView({ block: "start", behavior: "instant" });
  });
  const unsubscribe = onUserScroll(() => stopAnchoring?.());
  const timer = window.setTimeout(() => stopAnchoring?.(), SETTLE_MS);
  observer.observe(document.body);
  stopAnchoring = () => {
    observer.disconnect();
    unsubscribe();
    window.clearTimeout(timer);
    stopAnchoring = null;
  };
}

function syncUrl(view: View) {
  const url = new URL(window.location.href);
  if (url.pathname === "/agent-view") url.pathname = "/";
  if (view === "agent") url.searchParams.set("view", "agent");
  else url.searchParams.delete("view");
  window.history.replaceState(window.history.state, "", url);
}

export function AgentViewProvider({ initialView, children }: { initialView: View; children: ReactNode }) {
  const [view, setViewState] = useState<View>(initialView);
  const [announcement, setAnnouncement] = useState("");
  const [switches, setSwitches] = useState(0);
  // The section the last switch landed on. Until the visitor scrolls, switching back returns
  // there, rather than re-reading a position that may still be moving mid-transition.
  const lastAnchor = useRef<SectionId | null | undefined>(undefined);

  useEffect(
    () =>
      onUserScroll(() => {
        lastAnchor.current = undefined;
      }),
    [],
  );

  const setView = useCallback(
    (next: View, options: SetViewOptions = {}) => {
      if (next === view) return;
      const anchor = options.toTop ? null : lastAnchor.current !== undefined ? lastAnchor.current : sectionAtTop(view);
      lastAnchor.current = anchor;
      const root = document.documentElement;
      const apply = (scanline: boolean) => {
        // Set inside the update so only the new snapshot has the scanline.
        if (scanline) root.dataset.agentTransition = "";
        flushSync(() => {
          setViewState(next);
          setSwitches((n) => n + 1);
        });
        scrollToSection(next, anchor);
        keepAnchored(next, anchor);
      };

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduced && typeof document.startViewTransition === "function") {
        // A 350ms crossfade with one signal scanline sweeping down (see globals.css).
        const transition = document.startViewTransition(() => apply(true));
        void transition.finished.finally(() => delete root.dataset.agentTransition);
      } else {
        apply(false);
      }

      syncUrl(next);
      setAnnouncement(next === "agent" ? landing.agentView.announceAgent : landing.agentView.announceHuman);
    },
    [view],
  );

  return (
    <AgentViewContext.Provider value={{ view, setView, switches }}>
      {children}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </AgentViewContext.Provider>
  );
}
