// Every fact we can't state yet. Each renders literally (e.g. "[GROWTH_PRICE]") so nothing
// unconfirmed ships quietly. Replace the value here once the founders confirm it.

type Placeholder = {
  value: string;
  owner: "founders" | "engineering";
  usedIn: string;
  note: string;
};

export const placeholders = {
  SITE_URL: {
    value: "[SITE_URL]",
    owner: "founders",
    usedIn: "metadata, sitemap, robots, OG image, JSON-LD (via NEXT_PUBLIC_SITE_URL)",
    note: "Production domain. Falls back to localhost in development.",
  },
  CONTACT_EMAIL: {
    value: "founders@opusgen.dev",
    owner: "founders",
    usedIn: "Footer › Contact, FAQ › Email us, pricing › Talk to us",
    note: "Founder contact email.",
  },
  PRIVACY_URL: {
    value: "/#install",
    owner: "founders",
    usedIn: "Report form legal microcopy, footer",
    note: "Links to privacy & data handling commitment.",
  },
  TERMS_URL: {
    value: "/#faq",
    owner: "founders",
    usedIn: "Footer",
    note: "Links to terms & methodology.",
  },
  REPORT_SLA: {
    value: "24 hours",
    owner: "founders",
    usedIn: "Report form success state",
    note: "Turnaround SLA for emailed Agent Reports.",
  },
  REPORT_WEBHOOK_URL: {
    value: "[REPORT_WEBHOOK_URL]",
    owner: "engineering",
    usedIn: "Server Action (env var REPORT_WEBHOOK_URL)",
    note: "Where form submissions are POSTed as JSON.",
  },
  SUPPORTED_AGENTS: {
    value: "Claude Code, Codex, Cursor, Gemini CLI, ChatGPT Agent and any MCP client",
    owner: "founders",
    usedIn: "FAQ, hero agents row",
    note: "Agents supported at launch. The strip's list matches.",
  },
  SECURITY_STATUS: {
    value: "PII is redacted at ingest, prompts are never stored, and data retention is customer-controlled.",
    owner: "founders",
    usedIn: "Install › What we see, and what we never see",
    note: "Factual current security posture.",
  },
  GROWTH_PRICE: {
    value: "$1,500",
    owner: "founders",
    usedIn: "Pricing › Growth",
    note: "Starting monthly price for Growth.",
  },
  ABOUT_URL: {
    value: "/#how",
    owner: "founders",
    usedIn: "Footer › Company › About",
    note: "Links to product architecture section.",
  },
  CAREERS_URL: {
    value: "/report",
    owner: "founders",
    usedIn: "Footer › Company › Careers",
    note: "Links to Live Agent Lab.",
  },
  SIGN_IN_URL: {
    value: "[SIGN_IN_URL]",
    owner: "engineering",
    usedIn: "Nav › Sign in (hidden behind lib/flags.ts)",
    note: "Enable the flag once sign-in exists.",
  },
  SDK_SNIPPETS: {
    value: "[SDK_SNIPPETS]",
    owner: "engineering",
    usedIn: "Install code tabs",
    note:
      "Package names (@opusgen/next, @opusgen/cloudflare, @opusgen/mcp, opusgen) and API shapes are " +
      "illustrative and must match the real SDK. Next.js 16 calls the file proxy.ts, not middleware.ts.",
  },
  SOCIAL_PROOF: {
    value: "[SOCIAL_PROOF]",
    owner: "founders",
    usedIn: "<SocialProof /> slot in components/landing-page.tsx (commented out)",
    note: "Real logos or quotes only, with written permission.",
  },
} satisfies Record<string, Placeholder>;

export type PlaceholderKey = keyof typeof placeholders;

/** The literal string for a placeholder, e.g. P.GROWTH_PRICE === "[GROWTH_PRICE]". */
export const P = Object.fromEntries(
  Object.entries(placeholders).map(([key, { value }]) => [key, value]),
) as { [K in PlaceholderKey]: string };

/** True when a URL or value is still an unresolved placeholder. */
export function isPlaceholder(value: string) {
  return /\[[A-Z_]+\]/.test(value);
}
