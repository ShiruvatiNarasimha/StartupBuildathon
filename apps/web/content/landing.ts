// ALL words and numbers on the landing page. Components never hard-code copy.
// This file also feeds Agent View, /index.md and /llms-full.txt (via to-markdown.ts).
//
// Inline formatting in strings: **bold** and `code`. Nothing else.
//
// Product numbers are illustrative and labeled as such on the page. They follow one fictional
// customer, Postbox (an email API), so every figure on the page agrees with every other:
// 1,860 agent signups → 610 first working calls (43% of 1,420 keys) → 92 paid; the top failure
// is "403 on first send" (38%); the fix lifts lab success from 72% to 90%.
// Sourced statistics carry a `source` that resolves through sources.ts.

import { P } from "./placeholders";
import type { SourceId } from "./sources";

export type Link = { label: string; href: string };

export type SectionId =
  | "nav"
  | "hero"
  | "problem"
  | "shift"
  | "how"
  | "report"
  | "install"
  | "pricing"
  | "faq"
  | "get-report"
  | "footer";

export type StreamRow = {
  time: string;
  agent: string;
  surface: "docs" | "api" | "mcp" | "signup";
  action: string;
  status: string;
};

export type FunnelStep = { label: string; value: number };

export type IdentifyLine = {
  time: string;
  agent: string;
  via: string;
  conf: string;
  request: string;
};

export type ReportCategory = {
  id: string;
  label: string;
  vendors: readonly { name: string; share: number; you?: boolean }[];
  successWhenNamed: number;
  reasons: readonly { text: string; pct: number }[];
  fix: string;
};

export type TraceStep = {
  t: string;
  label: string;
  detail: string;
  /** ok: worked. error: failed. lost: the customer leaves. end: the agent reports back. */
  kind: "ok" | "error" | "lost" | "end";
};

const brand = "Opusgen";

export const landing = {
  meta: {
    title: "Opusgen · Analytics for software whose users are AI agents",
    description:
      "See how AI agents find, use and pay for your product. Find out why they fail, and prove the fix before you ship.",
    oneLine: "Opusgen is analytics for software whose users are AI agents.",
  },

  common: {
    brand,
    illustrative: "Illustrative data",
    openInDemo: "Open in the demo",
    fictional: "Fictional vendors",
    copyCode: "Copy code",
    copied: "Copied",
    skipToContent: "Skip to content",
    sourcePrefix: "Source",
    newTab: "opens in a new tab",
  },

  agentView: {
    header:
      "This is what an AI agent reads on our site. Most product sites look like noise here. Ours is built to be read.",
    tokensLabel: "tokens",
    linksLabel: "links",
    servedAs: "served as text/markdown",
    request: "GET /index.md",
    documentLabel: "The page as Markdown, exactly as AI agents receive it",
    announceAgent: "Agent View on. Showing the Markdown an AI agent reads.",
    announceHuman: "Human view on.",
  },

  // /llms.txt (llmstxt.org format). Link targets are relative so they resolve on any host.
  llms: {
    pagesTitle: "Pages",
    pages: [
      {
        label: "Home page as Markdown",
        href: "/index.md",
        note: "The full landing page, including how it works, pricing and the FAQ.",
      },
      {
        label: "Pricing",
        href: "/#pricing",
        note: "Start with a free report. Pricing is in beta.",
      },
      {
        label: "FAQ",
        href: "/#faq",
        note: "Common questions about agent analytics.",
      },
      {
        label: "Free Agent Report",
        href: "/#get-report",
        note: "Request a report for your product.",
      },
      {
        label: "Product demo",
        href: "/demo",
        note: "A clickable Opusgen workspace for a fictional email API, with illustrative data.",
      },
    ],
    optionalTitle: "Optional",
    optional: [
      {
        label: "Full text",
        href: "/llms-full.txt",
        note: "The same page as one Markdown file.",
      },
    ],
  },

  // Labels used only in the Markdown rendering of the page.
  markdown: {
    illustrative: "Illustrative data",
    fictional: "Fictional sample",
    youMarker: "(you)",
    tableShare: "Share of agent picks",
    tableVendor: "Vendor",
    tableStep: "Step",
    tableAccounts: "Accounts",
    tableTier: "Tier",
    tablePrice: "Price",
    tableFor: "For",
    tableIncludes: "Includes",
    tableTime: "Time",
    tableEvent: "Event",
    fieldsTitle: "The form asks for",
    categoryPrefix: "Category, one of",
  },

  nav: {
    id: "nav",
    homeLabel: `${brand} home`,
    label: "Main",
    links: [
      { label: "How it works", href: "#how" },
      { label: "Demo", href: "/demo" },
      { label: "Agent Report", href: "#report" },
      { label: "Install", href: "#install" },
      { label: "Pricing", href: "#pricing" },
      { label: "FAQ", href: "#faq" },
    ],
    agentView: {
      label: "Agent View",
      options: [
        { value: "human", label: "Human" },
        { value: "agent", label: "Agent" },
      ],
    },
    signIn: { label: "Sign in", href: P.SIGN_IN_URL },
    cta: { label: "Get free report", href: "#get-report" },
    menu: { open: "Open menu", close: "Close menu", title: "Menu" },
  },

  hero: {
    id: "hero",
    kicker: {
      text: "The free Agent Report for developer tools",
      action: "See a sample",
      href: "#report",
    },
    title: "See what AI agents do with your product.",
    // A/B alternates. Stored, not shown.
    titleAlternates: [
      "Your biggest users are AI agents. See what they do.",
      "See the users that never see your UI.",
    ],
    sub: "Opusgen tracks the coding agents that read your docs, sign up and call your API. See where they fail and what it costs you, then prove each fix in a sandbox before you ship.",
    primaryCta: { label: "Get your free Agent Report", href: "#get-report" },
    secondaryCta: { label: "Explore the demo", href: "/demo" },
    microcopy: "Free for developer tools. The report needs no integration.",

    // The product window. Postbox is a fictional email API.
    app: {
      ariaLabel:
        "Illustrative Opusgen dashboard for a fictional email API called Postbox: agent and human requests over 30 days, key metrics, the top failure and a live feed of agent requests.",
      workspace: "Postbox",
      path: ["Agents", "Overview"],
      // The window is the demo's first page; its sidebar opens the matching demo pages.
      demo: {
        label: "Open the demo",
        href: "/demo",
        pages: {
          Overview: "/demo",
          "Live stream": "/demo/live",
          Funnel: "/demo/funnel",
          Accounts: "/demo/accounts",
          "Lab runs": "/demo/lab",
          Failures: "/demo/failures",
          Fixes: "/demo/fixes",
        } as Record<string, string>,
      },
      range: "Last 30 days",
      sidebar: {
        primary: ["Overview", "Live stream", "Funnel", "Accounts"],
        lab: ["Lab runs", "Failures", "Fixes"],
        labTitle: "Lab",
        active: "Overview",
        // Open items beside sidebar entries: three failure clusters, one fix pull request.
        counts: { Failures: "3", Fixes: "1" } as Record<string, string>,
      },
      kpis: [
        { label: "Agent sessions", value: "48,210", delta: "+31%", tone: "up" },
        {
          label: "Agent share of signups",
          value: "58%",
          delta: "+9 pts",
          tone: "up",
        },
        {
          label: "First working call",
          value: "43%",
          delta: "−6 pts",
          tone: "down",
        },
        {
          label: "Agent-sourced MRR",
          value: "$38.4k",
          delta: "+$6.1k",
          tone: "up",
        },
      ],
      chart: {
        title: "Requests per day",
        unit: "k",
        legend: { agents: "Agents", humans: "Humans" },
        // Thousands of requests per day, oldest first. Weekends dip for humans, barely for agents.
        agents: [
          2.9, 3.2, 3.7, 3.6, 4, 3.8, 4, 4.3, 4.6, 4.8, 5.1, 4.8, 5.1, 5.1, 5.7,
          5.6, 6, 5.8, 6.1, 6.2, 6.3, 6.4, 6.9, 7, 7.4, 7.3, 7.2, 7.3, 7.8, 7.9,
        ],
        humans: [
          5.6, 5.2, 5.4, 5.5, 5.3, 3.8, 3.6, 5.4, 5, 5.2, 5.3, 5.2, 3.6, 3.6,
          5.3, 5, 5, 5, 4.9, 3.4, 3.6, 4.9, 5, 4.8, 4.7, 4.8, 3.5, 3.1, 4.7,
          4.8,
        ],
        crossDay: 12,
        crossLabel: "Agents pass humans",
        axis: ["Sep 10", "Sep 20", "Sep 30", "Oct 9"],
      },
      failure: {
        label: "Top failure",
        title: "403 on first send",
        detail: "38% of failed agent tasks",
        endpoint: "POST /v1/send",
        breakdownTitle: "Failed tasks by cause",
        action: "Fix ready · #214",
      },
      stream: {
        title: "Live",
        paused: "Paused",
        timezone: "Times in UTC",
        // The one honest marker on the dashboard, shown in its top bar.
        sample: "Illustrative data",
        columns: {
          time: "Time",
          agent: "Agent",
          surface: "Surface",
          action: "Request",
          status: "Status",
        },
        // Chronological. The stream shows the newest rows, newest first.
        rows: [
          {
            time: "14:02:11",
            agent: "claude-code",
            surface: "docs",
            action: "GET /docs/quickstart.md",
            status: "200",
          },
          {
            time: "14:02:14",
            agent: "codex",
            surface: "api",
            action: "POST /v1/api-keys",
            status: "201",
          },
          {
            time: "14:02:19",
            agent: "cursor",
            surface: "api",
            action: "POST /v1/send",
            status: "403",
          },
          {
            time: "14:02:20",
            agent: "cursor",
            surface: "api",
            action: "POST /v1/send",
            status: "403",
          },
          {
            time: "14:02:31",
            agent: "gemini-cli",
            surface: "mcp",
            action: "tools/call send_email",
            status: "ok",
          },
          {
            time: "14:02:37",
            agent: "claude-code",
            surface: "signup",
            action: "POST /signup",
            status: "201",
          },
          {
            time: "14:02:42",
            agent: "codex",
            surface: "docs",
            action: "GET /llms.txt",
            status: "200",
          },
          {
            time: "14:02:48",
            agent: "claude-code",
            surface: "api",
            action: "POST /v1/domains",
            status: "201",
          },
          {
            time: "14:02:53",
            agent: "cursor",
            surface: "docs",
            action: "GET /docs/errors/403.md",
            status: "200",
          },
          {
            time: "14:02:58",
            agent: "gemini-cli",
            surface: "api",
            action: "POST /v1/send",
            status: "202",
          },
          {
            time: "14:03:04",
            agent: "codex",
            surface: "mcp",
            action: "tools/list",
            status: "ok",
          },
          {
            time: "14:03:09",
            agent: "claude-code",
            surface: "api",
            action: "POST /v1/send",
            status: "403",
          },
        ] satisfies readonly StreamRow[],
        visibleRows: 6,
      },
    },
  },

  agents: {
    label: "Identifies the agents your users already run",
    body: "Every request is matched to the agent that sent it, by cryptographic signature, MCP client name, user agent or SDK tag. Each label carries a confidence score.",
    // Final list is confirmed at launch: see SUPPORTED_AGENTS in placeholders.ts.
    items: [
      "claude-code",
      "codex",
      "cursor",
      "gemini-cli",
      "chatgpt-agent",
      "any MCP client",
    ],
    // A terminal tailing the identification log, in logfmt. Confidence follows the method:
    // signatures are near-certain, MCP client names close behind, user agents alone the weakest.
    terminal: {
      title: "identify.log",
      status: "tail -f",
      ariaLabel:
        "Illustrative identification log: requests from claude-code, codex, cursor, gemini-cli, chatgpt-agent and an unnamed MCP client, each labeled with how it was identified and a confidence score.",
      visibleLines: 6,
      lines: [
        {
          time: "14:02:11.204",
          agent: "claude-code",
          via: "user-agent+sdk",
          conf: "0.95",
          request: "POST /v1/send",
        },
        {
          time: "14:02:12.871",
          agent: "codex",
          via: "user-agent+sdk",
          conf: "0.96",
          request: "POST /v1/api-keys",
        },
        {
          time: "14:02:14.033",
          agent: "cursor",
          via: "mcp.clientInfo",
          conf: "0.97",
          request: "tools/call send_email",
        },
        {
          time: "14:02:15.590",
          agent: "gemini-cli",
          via: "user-agent",
          conf: "0.91",
          request: "GET /llms.txt",
        },
        {
          time: "14:02:17.112",
          agent: "chatgpt-agent",
          via: "signature",
          conf: "0.99",
          request: "GET /pricing",
        },
        {
          time: "14:02:18.447",
          agent: "mcp-client",
          via: "mcp.clientInfo",
          conf: "0.84",
          request: "tools/list",
        },
        {
          time: "14:02:19.906",
          agent: "claude-code",
          via: "mcp.clientInfo",
          conf: "0.98",
          request: "tools/call send_email",
        },
        {
          time: "14:02:21.358",
          agent: "cursor",
          via: "user-agent",
          conf: "0.88",
          request: "POST /v1/send",
        },
        {
          time: "14:02:22.715",
          agent: "chatgpt-agent",
          via: "signature",
          conf: "0.99",
          request: "GET /docs/quickstart.md",
        },
        {
          time: "14:02:24.180",
          agent: "codex",
          via: "user-agent+sdk",
          conf: "0.96",
          request: "POST /v1/domains",
        },
        {
          time: "14:02:25.533",
          agent: "gemini-cli",
          via: "mcp.clientInfo",
          conf: "0.97",
          request: "tools/call send_email",
        },
        {
          time: "14:02:27.064",
          agent: "claude-code",
          via: "user-agent+sdk",
          conf: "0.95",
          request: "GET /docs/errors/403.md",
        },
      ] satisfies readonly IdentifyLine[],
    },
  },

  problem: {
    id: "problem",
    demo: { label: "Replay this session in the demo", href: "/demo/lab/412?agent=cursor&task=send" },
    title: "Your dashboard logged a signup. The agent installed a competitor.",
    body: "Agents don't click, scroll or file tickets. They read your docs as text, call your API, hit an error and switch vendors in a few minutes. Click-based analytics records one healthy signup and nothing else.",
    dashboard: {
      tool: "Your product analytics",
      session: "New user · 14:02",
      value: "1 new signup",
      metrics: [
        { label: "Page views", value: "0" },
        { label: "Clicks", value: "0" },
        { label: "Session length", value: "0:00" },
        { label: "Support tickets", value: "0" },
      ],
      status: "Healthy",
      statusLabel: "Account status",
      activity: { label: "Events since signup", empty: "No events recorded" },
    },
    trace: {
      title: "What the agent actually did",
      agent: "cursor",
      duration: "4 min 12 s",
      steps: [
        {
          t: "0:00",
          label: "Reads four docs pages as Markdown",
          detail: "GET /docs/quickstart.md",
          kind: "ok",
        },
        {
          t: "0:41",
          label: "Creates an account through your API",
          detail: "POST /v1/accounts · 201",
          kind: "ok",
        },
        {
          t: "0:58",
          label: "First call returns `403 Forbidden`",
          detail: "POST /v1/send · 403",
          kind: "error",
        },
        {
          t: "1:06",
          label: "Retries four times, same error",
          detail: "POST /v1/send · 403 ×4",
          kind: "error",
        },
        {
          t: "2:30",
          label: "**Installs a competitor instead**",
          detail: "npm install relaymail",
          kind: "lost",
        },
        {
          t: "4:12",
          label: 'Tells its user: "Done."',
          detail: "Session ends",
          kind: "end",
        },
      ] satisfies readonly TraceStep[],
      outcome: {
        value: "1 customer lost",
        sub: "Your dashboard still says: healthy.",
      },
    },
    footnote: "Illustrative session. Relaymail is a fictional vendor.",
  },

  shift: {
    id: "shift",
    title: "Agents became the majority user of developer software in 2026.",
    body: "It took six months and reached every industry in Mintlify's data. Most of these visitors never render a page, so a pageview-based dashboard counts almost none of them.",
    stats: [
      {
        value: "66%",
        label:
          "of traffic on Mintlify-hosted docs came from agents in July 2026, up from 15% in January",
        source: "mintlify-docs-traffic",
      },
      {
        value: "213M",
        label:
          "agent requests against 105M human page loads on Mintlify-hosted docs in July 2026",
        source: "mintlify-docs-traffic",
      },
      {
        value: "70%",
        label:
          "of new Supabase databases are created by agents or AI-driven tools",
        source: "supabase-funding",
      },
      {
        value: "80%+",
        label: "of databases provisioned on Neon were created by AI agents",
        source: "techcrunch-neon",
      },
    ] satisfies readonly { value: string; label: string; source: SourceId }[],
    chart: {
      figure: "Fig. 1",
      title: "Agent share of docs traffic, by industry",
      ariaLabel:
        "Dumbbell chart of agent share of docs traffic by industry, February to August 2026. Every industry rose; fintech and payments rose from 20.5% to 70%.",
      legend: { start: "Feb 2026", end: "Aug 2026" },
      threshold: { value: 50, label: "Agents outnumber humans" },
      ticks: [0, 25, 50, 75, 100],
      sourceLine:
        "Agent share of docs traffic on Mintlify-hosted docs, by industry, February to August 2026.",
      source: "mintlify-data" as SourceId,
      table: {
        caption:
          "Agent share of docs traffic by industry, February and August 2026, in percent",
        industry: "Industry",
        start: "February 2026",
        end: "August 2026",
      },
      // Sorted by August value.
      rows: [
        { industry: "Fintech & payments", start: 20.5, end: 70 },
        { industry: "Crypto & web3", start: 24.6, end: 62.5 },
        { industry: "Agent platforms & AI tooling", start: 13, end: 47.3 },
        { industry: "AI coding tools", start: 12.3, end: 46.8 },
        { industry: "AI models & inference", start: 9.1, end: 41.4 },
        { industry: "Dev infrastructure & data", start: 15.5, end: 37.9 },
        { industry: "SaaS & business apps", start: 14.4, end: 34.4 },
      ],
    },
    discipline: {
      text: "The work has a name now. Microsoft defined agent experience (AX) by two measures: whether an agent chooses you, and whether it uses you correctly. Netlify open-sourced AXIS to score it.",
      sources: ["microsoft-ax", "netlify-axis"] as SourceId[],
    },
  },

  how: {
    id: "how",
    title:
      "Agents are invisible in production, but perfectly testable in a sandbox.",
    intro:
      "Opusgen runs two engines. A production pipeline records what agents did on your docs, API, MCP server and signup. An agent lab runs real coding agents against you every night to show why. Both feed one diagnosis.",
    engines: {
      ariaLabel:
        "Diagram: the production pipeline and the agent lab both feed one diagnosis layer, which produces failure clusters, fix pull requests and verified lift.",
      production: {
        name: "Production pipeline",
        role: "What agents did",
        inputs: ["Docs", "API", "MCP", "Signup", "Billing"],
      },
      lab: {
        name: "Agent lab",
        role: "Why they did it",
        inputs: ["5 agents", "50 tasks", "Nightly sandboxes"],
      },
      diagnosis: {
        name: "Diagnosis",
        outputs: ["Failure clusters", "Fix pull requests", "Verified lift"],
      },
    },
    chapters: {
      identify: {
        engine: "production",
        title: "Know which agent sent every request.",
        body: "Add a few lines at your docs edge, API gateway, MCP server and signup flow. Signed agents, MCP client names, declared user agents and SDK tags tell us which agent sent each request, and how sure we are.",
        points: [
          {
            text: "Cryptographic agent signatures (Web Bot Auth) are verified",
            source: "cloudflare-signed-agents" as SourceId,
          },
          { text: "MCP client names and SDK tags are read on every call" },
          { text: "Every label carries a confidence score" },
        ],
        visual: {
          ariaLabel:
            "Illustrative request inspector: four signals identify a request as claude-code with 0.94 confidence.",
          demoHref: "/demo/live?status=403",
          request: {
            method: "POST",
            path: "/v1/api-keys",
            status: "201",
            time: "14:02:14",
          },
          signalsTitle: "Signals",
          signals: [
            { label: "Agent signature", value: "verified", strong: true },
            { label: "Declared user agent", value: "claude-code" },
            { label: "SDK tag", value: "postbox-node 4.2" },
            { label: "Docs read as Markdown", value: "3 s before call" },
          ],
          verdictTitle: "Identified as",
          verdict: [
            { label: "Agent", value: "claude-code" },
            { label: "Harness", value: "terminal" },
            { label: "Surface", value: "api" },
            { label: "Account", value: "acct_8f2c" },
          ],
          confidenceLabel: "Confidence",
          confidence: 0.94,
        },
      },
      revenue: {
        engine: "production",
        title: "Follow every agent-started account to revenue.",
        body: "We stitch docs reads, signups, keys and calls into one journey per account, and keep the agent attribution all the way through billing. Split the funnel by agent and see where each one drops.",
        aside:
          "Leadership gets one number for the board: agent-sourced revenue.",
        visual: {
          ariaLabel:
            "Illustrative agent funnel from docs read to paid, filterable by agent.",
          demoHref: "/demo/funnel",
          title: "Agent funnel",
          subtitle: "Agent-started accounts · last 30 days",
          filterLabel: "Filter by agent",
          all: "All agents",
          steps: [
            "Docs read",
            "Signup",
            "API key",
            "First working call",
            "Paid",
          ],
          highlight: "First working call",
          // [docs read, signup, API key, first working call, paid]. Agents sum to "All agents".
          series: {
            "All agents": [4210, 1860, 1420, 610, 92],
            "claude-code": [1630, 760, 610, 318, 47],
            codex: [1120, 498, 382, 150, 22],
            cursor: [940, 372, 266, 72, 11],
            "gemini-cli": [520, 230, 162, 70, 12],
          } as Record<string, readonly number[]>,
          conversionLabel: "of keys reach a working call",
          // Thousands of dollars, split by each agent's share of the 92 paid accounts.
          revenue: {
            label: "Agent-sourced MRR",
            prefix: "$",
            suffix: "k",
            values: {
              "All agents": 38.4,
              "claude-code": 19.6,
              codex: 9.2,
              cursor: 4.6,
              "gemini-cli": 5,
            } as Record<string, number>,
          },
        },
      },
      lab: {
        engine: "lab",
        title: "Find out why they fail before your customers do.",
        body: "Every night, real coding agents run realistic tasks in sandboxes against you and your category. We grade whether the agent picked you, whether the code worked, and how many turns, tokens and minutes it took. Failures cluster by cause and point at the page, error or tool behind them.",
        visual: {
          ariaLabel:
            "Illustrative lab run: five agents by eight tasks. The send task fails for four of five agents. Failures group into three causes; the largest is 403 on first send at 38%.",
          title: "Nightly lab run",
          demoHref: "/demo/lab/412",
          run: "Run 412 · 40 tasks · 5 agents",
          agents: [
            "claude-code",
            "codex",
            "cursor",
            "gemini-cli",
            "chatgpt-agent",
          ],
          tasks: [
            "install",
            "auth",
            "send",
            "domain",
            "webhook",
            "template",
            "retry",
            "billing",
          ],
          // [agent][task]: true = pass. Failures cluster on the task, not the agent.
          results: [
            [true, true, false, true, true, true, true, true],
            [true, true, false, true, false, true, true, true],
            [true, true, false, true, true, true, false, true],
            [true, true, false, true, true, true, true, true],
            [true, true, true, true, true, true, true, false],
          ],
          legend: { pass: "Pass", fail: "Fail" },
          grades: [
            { label: "Picked Postbox", value: "18%" },
            { label: "Code worked", value: "72%" },
            { label: "Median turns", value: "14" },
            { label: "Median time", value: "4.2 min" },
          ],
          clustersTitle: "Failure clusters",
          clusters: [
            { label: "403 on first send", pct: 38, cause: "src/errors.ts" },
            {
              label: "Deprecated SDK call",
              pct: 24,
              cause: "/docs/quickstart",
            },
            {
              label: "MCP schema mismatch",
              pct: 14,
              cause: "tools/send_email",
            },
          ],
        },
      },
      fix: {
        engine: "diagnosis",
        title: "Ship the fix with the proof attached.",
        body: "Opusgen opens a pull request against your docs, error messages or MCP tool descriptions. It reruns the lab on your preview deploy and posts the lift before you merge.",
        visual: {
          ariaLabel:
            "Illustrative pull request that rewrites a 403 error message. A lab rerun on the preview lifts success from 72% to 90%.",
          demoHref: "/demo/fixes/214",
          pr: {
            repo: "postbox/api",
            number: "#214",
            title: "Name the missing scope in 403 errors",
            author: "opusgen[bot]",
            file: "src/errors.ts",
            line: 48,
            removed: 'throw new ApiError(403, "Forbidden");',
            added:
              'throw new ApiError(403, "This key can\'t send email. Add the send:email scope at /settings/keys.");',
          },
          check: {
            name: "Opusgen lab",
            detail: "40 runs on preview",
            status: "Passed",
          },
          metric: "Lab success rate",
          before: 72,
          after: 90,
          beforeLabel: "main",
          afterLabel: "preview",
        },
      },
    },
    extras: [
      {
        key: "alerts",
        title: "Model-release alerts",
        body: "A new model ships overnight. By morning you know if agents still succeed with you.",
        toast: {
          kind: "Model release",
          time: "06:12",
          text: "codex vNext: efficacy −12 pts on `/v1/send`",
        },
      },
      {
        key: "warehouse",
        title: "Warehouse export",
        body: "Agent events and revenue land in Snowflake or BigQuery next to your own data.",
        table: "agent_events",
        columns: [
          { name: "ts", type: "timestamp" },
          { name: "agent", type: "string" },
          { name: "surface", type: "string" },
          { name: "account_id", type: "string" },
          { name: "revenue_usd", type: "numeric" },
        ],
      },
    ],
  },

  report: {
    id: "report",
    title: "Find out if agents pick you.",
    sub: "The free Agent Report runs real coding agents on 50 tasks in your category, across five popular stacks. You see who they choose, how often they succeed with you, why they skipped you, and the one fix that would move you most.",
    label: "Sample report · fictional vendors and numbers",
    document: {
      name: "Agent Report",
      meta: ["50 tasks", "5 stacks", "5 agents"],
    },
    tabsLabel: "Report category",
    metricTitle: "Share of agent picks",
    metricNote: "Tasks that didn't name a vendor",
    successTitle: "Success when named",
    successNote: "Tasks that asked for you by name",
    youSuffix: "(you)",
    skippedTitle: "Why agents skipped you",
    runsSuffix: "of runs",
    fixTitle: "The fix that would move you most",
    cta: { label: "Get your real report", href: "#get-report" },
    categories: [
      {
        id: "email",
        label: "Email APIs",
        vendors: [
          { name: "Relaymail", share: 41 },
          { name: "Sendwell", share: 27 },
          { name: "Postbox", share: 18, you: true },
          { name: "Letterkit", share: 14 },
        ],
        successWhenNamed: 64,
        reasons: [
          { text: "Quickstart calls a deprecated `send()` signature", pct: 34 },
          { text: "`403` on first send with the default key scope", pct: 29 },
          {
            text: "Docs served as HTML only, so agents ran out of context",
            pct: 18,
          },
        ],
        fix: "Return a 403 that names the missing scope and links to the fix. Lab rerun: +9 pts pick share.",
      },
      {
        id: "auth",
        label: "Auth",
        vendors: [
          { name: "Gatewise", share: 38 },
          { name: "Passlane", share: 29, you: true },
          { name: "Tokenhaus", share: 21 },
          { name: "Keyward", share: 12 },
        ],
        successWhenNamed: 71,
        reasons: [
          { text: "Next.js example targets the old Pages Router", pct: 31 },
          {
            text: "Callback URL error doesn't say which URL is wrong",
            pct: 22,
          },
          { text: "No MCP tool to create a test user", pct: 14 },
        ],
        fix: "Update the Next.js quickstart to the App Router. Lab rerun: +7 pts pick share.",
      },
      {
        id: "databases",
        label: "Databases",
        vendors: [
          { name: "Rowstack", share: 36, you: true },
          { name: "Tablefin", share: 33 },
          { name: "Shardly", share: 19 },
          { name: "Datavale", share: 12 },
        ],
        successWhenNamed: 77,
        reasons: [
          {
            text: "Connection string format in the docs is out of date",
            pct: 26,
          },
          { text: "Free-tier limits aren't stated in the docs", pct: 19 },
          { text: "CLI login needs a browser, so agents stall", pct: 15 },
        ],
        fix: "Add a non-interactive `--token` flag to `rowstack login`. Lab rerun: +6 pts pick share.",
      },
    ] satisfies readonly ReportCategory[],
  },

  install: {
    id: "install",
    title: "Live in an afternoon.",
    sub: "Three small changes on your side. No client-side script, and nothing your users ever see.",
    steps: [
      {
        title: "Add the edge snippet",
        body: "One middleware in front of your docs and API.",
      },
      {
        title: "Wrap your MCP server",
        body: "Tool calls arrive with the client's name attached.",
      },
      {
        title: "Connect billing",
        body: "Agent-started accounts carry through to revenue.",
      },
    ],
    tabsLabel: "Integration",
    // Package names and API shapes are placeholders: see SDK_SNIPPETS in placeholders.ts.
    tabs: [
      {
        id: "next",
        label: "Next.js",
        file: "proxy.ts",
        lang: "ts",
        code: `// proxy.ts
import { opusgen } from "@opusgen/next";

export default opusgen({ key: process.env.OPUSGEN_KEY });`,
      },
      {
        id: "cloudflare",
        label: "Cloudflare Worker",
        file: "worker.ts",
        lang: "ts",
        code: `// worker.ts
import { withOpusgen } from "@opusgen/cloudflare";
import app from "./app";

export default withOpusgen(app, { keyBinding: "OPUSGEN_KEY" });`,
      },
      {
        id: "mcp",
        label: "MCP server",
        file: "mcp-server.ts",
        lang: "ts",
        code: `// mcp-server.ts
import { withOpusgen } from "@opusgen/mcp";

const server = withOpusgen(createServer(), {
  key: process.env.OPUSGEN_KEY,
});`,
      },
      {
        id: "fastapi",
        label: "FastAPI",
        file: "main.py",
        lang: "python",
        code: `# main.py
import os

from fastapi import FastAPI
from opusgen.fastapi import OpusgenMiddleware

app = FastAPI()
app.add_middleware(OpusgenMiddleware, key=os.environ["OPUSGEN_KEY"])`,
      },
    ] as const,
    privacy: {
      title: "What we see, and what we never see",
      sees: {
        label: "We see",
        items: [
          "Requests to your docs, API, MCP server and signup",
          "Which agent sent each one, and how sure we are",
          "The account and billing events you connect",
        ],
      },
      never: {
        label: "We never see",
        items: [
          "Prompts, or the conversation between a person and their agent",
          "PII. It is redacted at ingest, and you control retention",
        ],
      },
      neutral:
        "Not owned by any model provider. Every agent is measured the same way.",
      security: P.SECURITY_STATUS,
    },
  },

  pricing: {
    id: "pricing",
    title: "Start with a free report.",
    note: "Pricing is in beta.",
    featuredLabel: "Most teams start here",
    forLabel: "For",
    includesLabel: "Includes",
    tiers: [
      {
        name: "Free",
        price: "$0",
        for: "Seeing where you stand",
        includes: ["Monthly Agent Report for one category"],
        cta: { label: "Get free report", href: "#get-report" },
        featured: false,
      },
      {
        name: "Growth",
        price: `from ${P.GROWTH_PRICE}/mo`,
        for: "Teams with live agent traffic",
        includes: ["Production telemetry", "Weekly lab runs", "Alerts"],
        // Points at the form until CONTACT_EMAIL exists.
        cta: { label: "Talk to us", href: "#get-report" },
        featured: true,
      },
      {
        name: "Scale",
        price: "Custom",
        for: "Companies where agents drive revenue",
        includes: [
          "Nightly lab",
          "Benchmarks",
          "Fix pull requests",
          "Warehouse export",
        ],
        cta: { label: "Talk to us", href: "#get-report" },
        featured: false,
      },
      {
        name: "Enterprise",
        price: "Custom",
        for: "Multiple products",
        includes: ["Custom task suites", "SSO", "Data residency"],
        cta: { label: "Talk to us", href: "#get-report" },
        featured: false,
      },
    ],
  },

  faq: {
    id: "faq",
    title: "Common questions",
    more: {
      text: "Not covered here?",
      link: "Email us",
      href: `mailto:${P.CONTACT_EMAIL}`,
    },
    items: [
      {
        q: "Is this SEO or GEO?",
        a: "No. GEO tools measure what chatbots say about your brand. Opusgen measures whether agents can actually use your product, and what that is worth.",
      },
      {
        q: "How do you know a request came from an agent?",
        a: "We combine cryptographic signatures, declared clients, MCP client names, SDK tags and behavior, give every label a confidence score, and attribute at the account level.",
      },
      {
        q: "Do you see my users' prompts?",
        a: "No. We see requests to your product, never the conversation between a person and their agent.",
      },
      {
        q: "Which agents do you support?",
        a: `${P.SUPPORTED_AGENTS}. Coding agents first, then browser agents and any MCP client.`,
      },
      {
        q: "How is this different from LangSmith or PostHog?",
        a: "Those observe agents you build, or humans in your UI. Opusgen measures outside agents using your product.",
      },
      {
        q: "Do I need to change my product?",
        a: "Usually not. Most fixes land in docs, error messages and MCP tool descriptions.",
      },
      {
        q: "What's in the free report?",
        a: "Your pick rate against your category, your success rate when named, your top three failure causes, and one concrete fix.",
      },
      {
        q: "Will you show agents different content than humans?",
        a: "No. We improve the content both read. We never cloak.",
      },
    ],
  },

  getReport: {
    id: "get-report",
    title: "See your product the way agents do.",
    sub: "Tell us where to look. We'll run the agents and send your report.",
    includesTitle: "Your report shows",
    includes: [
      "Your pick rate against your category",
      "Your success rate when agents ask for you by name",
      "Your top three failure causes",
      "One concrete fix, tested in the lab",
    ],
    fields: {
      email: { label: "Work email", placeholder: "you@company.com" },
      url: {
        label: "Product or docs URL",
        placeholder: "https://docs.example.com",
      },
      category: {
        label: "Category",
        placeholder: "Choose a category",
        options: [
          "Email & messaging",
          "Auth",
          "Databases & backend",
          "Search & data APIs",
          "Observability",
          "Other",
        ],
      },
      honeypot: { label: "Leave this field empty" },
    },
    submit: "Get my free Agent Report",
    pending: "Sending",
    legal: {
      before: "By requesting a report you agree to our ",
      link: "privacy policy",
      href: P.PRIVACY_URL,
      after: ".",
    },
    success: {
      title: "Report queued.",
      body: `We'll email you within ${P.REPORT_SLA}.`,
    },
    errors: {
      summary: "Check the highlighted fields.",
      email: "Enter a work email, like you@company.com.",
      url: "Enter your product or docs URL, starting with https://.",
      category: "Choose a category.",
      rateLimited:
        "Too many requests from your network. Try again in a few minutes.",
      server: "We couldn't queue your report. Try again, or email us.",
    },
  },

  footer: {
    id: "footer",
    tagline: "Analytics for software whose users are AI agents.",
    navLabel: "Footer",
    columns: [
      {
        title: "Product",
        links: [
          { label: "How it works", href: "#how" },
          { label: "Demo", href: "/demo" },
          { label: "Agent Report", href: "#report" },
          { label: "Install", href: "#install" },
          { label: "Pricing", href: "#pricing" },
        ],
      },
      {
        title: "Company",
        links: [
          { label: "About", href: P.ABOUT_URL },
          { label: "Careers", href: P.CAREERS_URL },
          { label: "Contact", href: `mailto:${P.CONTACT_EMAIL}` },
        ],
      },
      {
        title: "For agents",
        links: [
          { label: "/llms.txt", href: "/llms.txt" },
          { label: "/llms-full.txt", href: "/llms-full.txt" },
          { label: "/index.md", href: "/index.md" },
          { label: "Agent View", href: "/?view=agent" },
        ],
      },
    ] satisfies readonly { title: string; links: readonly Link[] }[],
    legal: [
      { label: "Privacy", href: P.PRIVACY_URL },
      { label: "Terms", href: P.TERMS_URL },
    ] satisfies readonly Link[],
    // The token and link counts beside this are computed from /index.md at build time.
    agent: {
      title: "Built to be read by agents",
      body: "Every word and number on this page is also served as Markdown, for the agents that read it.",
      action: "Switch to Agent View",
    },
    backToTop: { label: "Back to top", href: "#top" },
  },
} as const;

export type Landing = typeof landing;
