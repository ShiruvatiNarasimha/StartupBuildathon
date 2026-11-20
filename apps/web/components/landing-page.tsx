import { AgentViewProvider, type View } from "./agent-view/agent-view-context";
import { AgentViewSwitch } from "./agent-view/agent-view-switch";
import { estimateStyle, type Estimate } from "@/lib/estimate";
import { HydrateOnVisible as Deferred } from "./hydrate-on-visible";
import { Nav } from "./sections/01-nav";
import { Hero } from "./sections/02-hero";
import { Shift } from "./sections/04-shift";
import { Problem } from "./sections/05-problem";
import { How } from "./sections/07-how";
import { Report } from "./sections/09-report";
import { Install } from "./sections/10-install";
import { Pricing } from "./sections/14-pricing";
import { Faq } from "./sections/16-faq";
import { GetReport } from "./sections/17-get-report";
import { Footer } from "./sections/18-footer";

// Measured section heights in px, [390px, 1440px], used until each section first renders.
// Re-measure after layout changes, or anchored scrolls (Agent View, nav links) land off target.
const H = {
  problem: [1460, 940],
  shift: [1720, 1010],
  how: [5640, 3550],
  report: [1370, 1020],
  install: [1420, 960],
  pricing: [1640, 780],
  faq: [840, 730],
  getReport: [1100, 660],
  footer: [965, 515],
} satisfies Record<string, Estimate>;

/**
 * The whole page. "/" starts in the human view; "/agent-view" (shared ?view=agent links) in Agent View.
 *
 * The story: what Opusgen is (hero, with the product) → the blind spot (problem) → it's
 * everywhere (shift) → how it works (two engines, four chapters) → try it (report) → install →
 * pricing → questions → the form.
 */
export function LandingPage({ initialView }: { initialView: View }) {
  return (
    <AgentViewProvider initialView={initialView}>
      <div id="top">
        <Nav />
        <AgentViewSwitch>
          <main id="main" tabIndex={-1} className="outline-none">
            <Hero />
            {/* Hidden until real logos or quotes arrive with written permission. See SOCIAL_PROOF in content/placeholders.ts. */}
            {/* <SocialProof /> */}
            {/* Below the fold: rendered on the server, hydrated as each one approaches. */}
            <Deferred estimate={H.problem}>
              <Problem />
            </Deferred>
            <Deferred estimate={H.shift}>
              <Shift />
            </Deferred>
            <Deferred estimate={H.how}>
              <How />
            </Deferred>
            <Deferred estimate={H.report}>
              <Report />
            </Deferred>
            <Deferred estimate={H.install}>
              <Install />
            </Deferred>
            <div className="defer-render" style={estimateStyle(H.pricing)}>
              <Pricing />
            </div>
            <Deferred estimate={H.faq}>
              <Faq />
            </Deferred>
            {/* Typed input and focus carry over when it wakes, so the form can wait too. */}
            <Deferred estimate={H.getReport}>
              <GetReport />
            </Deferred>
          </main>
          <Deferred estimate={H.footer}>
            <Footer />
          </Deferred>
        </AgentViewSwitch>
      </div>
    </AgentViewProvider>
  );
}
