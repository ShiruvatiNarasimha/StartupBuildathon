import { toMarkdown } from "@/content/to-markdown";

export const dynamic = "force-static";

export function GET() {
  return new Response(toMarkdown().markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // The HTML page is the canonical version of this document.
      Link: '</>; rel="canonical"',
    },
  });
}
