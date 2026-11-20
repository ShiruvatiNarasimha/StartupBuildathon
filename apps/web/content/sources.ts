// Every statistic on the page cites one of these. Use no other numbers (brief, section 2).
// Order is order of first appearance on the page, which sets the footnote numbers.
// Titles come from each page's URL slug or describe the cited figure; they are not invented headlines.

export type SourceId =
  | "mintlify-docs-traffic"
  | "supabase-funding"
  | "techcrunch-neon"
  | "mintlify-data"
  | "cloudflare-signed-agents"
  | "microsoft-ax"
  | "netlify-axis";

export type Source = {
  id: SourceId;
  publisher: string;
  title: string;
  url: string;
};

export const sources: readonly Source[] = [
  {
    id: "mintlify-docs-traffic",
    publisher: "Mintlify",
    title: "State of docs traffic",
    url: "https://www.mintlify.com/blog/state-of-docs-traffic",
  },
  {
    id: "supabase-funding",
    publisher: "PR Newswire",
    title: "Supabase announces $150M in new funding and Turso acquisition",
    url: "https://www.prnewswire.com/news-releases/supabase-announces-150m-in-new-funding-and-turso-acquisition-302896752.html",
  },
  {
    id: "techcrunch-neon",
    publisher: "TechCrunch",
    title: "Databricks on AI agents creating Neon databases, May 2025",
    url: "https://techcrunch.com/?p=3007047",
  },
  {
    id: "mintlify-data",
    publisher: "Mintlify",
    title: "Agent share of docs traffic by industry",
    url: "https://www.mintlify.com/data",
  },
  {
    id: "microsoft-ax",
    publisher: "Microsoft",
    title: "What is agent experience (AX)?",
    url: "https://developer.microsoft.com/blog/what-is-agent-experience-ax/",
  },
  {
    id: "netlify-axis",
    publisher: "Netlify",
    title: "AXIS, an open framework for scoring agent experience",
    url: "https://github.com/netlify/axis",
  },
  {
    id: "cloudflare-signed-agents",
    publisher: "Cloudflare",
    title: "Signed agents",
    url: "https://blog.cloudflare.com/signed-agents/",
  },
];

export function getSource(id: SourceId) {
  const index = sources.findIndex((source) => source.id === id);
  const source = sources[index];
  if (!source) throw new Error(`Unknown source: ${id}`);
  return { ...source, n: index + 1 };
}
