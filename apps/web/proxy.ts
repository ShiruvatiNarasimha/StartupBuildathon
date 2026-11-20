// Next.js 16 "proxy" (formerly middleware.ts). Runs on the Node runtime before routes render.
import { NextResponse, type NextRequest } from "next/server";
import { detectAgent, prefersMarkdown } from "@/lib/known-agents";

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const accept = request.headers.get("accept");

  // Customer zero: log every request from a known AI agent as one structured line.
  const agent = detectAgent(request.headers);
  if (agent) {
    console.log(
      JSON.stringify({
        event: "agent_request",
        ts: new Date().toISOString(),
        agent: agent.name,
        signed: agent.signed,
        method: request.method,
        path: pathname,
        accept,
        userAgent: request.headers.get("user-agent"),
      }),
    );
  }

  if (pathname !== "/") return NextResponse.next();

  // Content negotiation: agents that ask for Markdown get the page as Markdown.
  let response: NextResponse;
  if (prefersMarkdown(accept)) {
    response = NextResponse.rewrite(new URL("/index.md", request.url));
  } else if (searchParams.get("view") === "agent") {
    // Shared Agent View links render server-side from a static route, so "/" stays static.
    response = NextResponse.rewrite(new URL("/agent-view", request.url));
  } else {
    response = NextResponse.next();
  }
  // Caches must key "/" on Accept, or a browser could be served Markdown.
  response.headers.set("Vary", "Accept");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|avif|woff2?|ttf)$).*)"],
};
