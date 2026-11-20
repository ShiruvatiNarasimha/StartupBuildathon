import { toMarkdown } from "@/content/to-markdown";

export const dynamic = "force-static";

export function GET() {
  return new Response(toMarkdown().markdown, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
