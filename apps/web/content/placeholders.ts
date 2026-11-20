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
    value: "[CONTACT_EMAIL]",
    owner: "founders",
    usedIn: "Footer › Contact, FAQ › Email us, pricing › Talk to us",
    note: "Until set, 'Talk to us' points at the report form.",
  },
  PRIVACY_URL: {
    value: "[PRIVACY_URL]",
    owner: "founders",
    usedIn: "Report form legal microcopy, footer",
    note: "Privacy policy URL.",
  },
  TERMS_URL: {
    value: "[TERMS_URL]",
    owner: "founders",
    usedIn: "Footer",
    note: "Terms of service URL.",
  },
  REPORT_SLA: {
    value: "[REPORT_SLA]",
    owner: "founders",
    usedIn: "Report form success state",
    note: "How soon a requested report arrives, e.g. '3 business days'.",
  },
  REPORT_WEBHOOK_URL: {
    value: "[REPORT_WEBHOOK_URL]",
    owner: "engineering",
    usedIn: "Server Action (env var REPORT_WEBHOOK_URL)",
    note: "Where form submissions are POSTed as JSON.",
  },
  SUPPORTED_AGENTS: {
    value: "[SUPPORTED_AGENTS]",
    owner: "founders",
    usedIn: "FAQ, hero agents row",
    note: "Agents supported at launch. The strip's list must match.",
  },
  SECURITY_STATUS: {
    value: "[SECURITY_STATUS]",
    owner: "founders",
    usedIn: "Install › What we see, and what we never see",
    note: "State only what is true. Never 'SOC 2 certified' without confirmation.",
  },
  GROWTH_PRICE: {
    value: "[GROWTH_PRICE]",
    owner: "founders",
    usedIn: "Pricing › Growth",
    note: "Starting monthly price for Growth.",
  },
  ABOUT_URL: {
    value: "[PLACEHOLDER]",
    owner: "founders",
    usedIn: "Footer › Company › About",
    note: "About page.",
  },
  CAREERS_URL: {
    value: "[PLACEHOLDER]",
    owner: "founders",
    usedIn: "Footer › Company › Careers",
    note: "Careers page.",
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
