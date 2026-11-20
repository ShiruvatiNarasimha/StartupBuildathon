"use client";

import { useEffect } from "react";

/**
 * One observer for every [data-reveal] element on the page. Marks each element revealed once,
 * when it is 15% into the viewport ("center" elements: when they reach mid-viewport).
 */
export function RevealObserver() {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.motionReady = "";

    const reveal = (el: Element) => el.setAttribute("data-revealed", "");
    const pending = [...document.querySelectorAll("[data-reveal]:not([data-revealed])")];

    if (!("IntersectionObserver" in window)) {
      pending.forEach(reveal);
      return;
    }

    const onEnter: IntersectionObserverCallback = (entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal(entry.target);
        observer.unobserve(entry.target);
      }
    };
    const standard = new IntersectionObserver(onEnter, { rootMargin: "0px 0px -15% 0px" });
    const center = new IntersectionObserver(onEnter, { rootMargin: "0px 0px -50% 0px" });
    // Center reveals rest at a dimmed opacity; enter that state only one screen ahead.
    const arm = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-armed", "");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px 100% 0px" },
    );

    const watch = (el: Element) => {
      if (el.getAttribute("data-reveal") === "center") {
        arm.observe(el);
        center.observe(el);
      } else {
        standard.observe(el);
      }
    };
    pending.forEach(watch);

    // Content that mounts later (e.g. returning from Agent View) reveals the same way.
    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches("[data-reveal]:not([data-revealed])")) watch(node);
          node.querySelectorAll("[data-reveal]:not([data-revealed])").forEach(watch);
        }
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      standard.disconnect();
      center.disconnect();
      arm.disconnect();
    };
  }, []);

  return null;
}
