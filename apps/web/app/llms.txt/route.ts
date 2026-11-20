import { toLlmsTxt } from "@/content/to-markdown";

export const dynamic = "force-static";

export function GET() {
  return new Response(toLlmsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
