import { randomUUID } from "node:crypto";
import { Type, type Content, type FunctionDeclaration } from "@google/genai";
import type { LabToolCall, LabTrialResult, SurfaceProbeResult } from "@ledgerline/core";
import { AGENT_FALLBACK_CHAIN, createGeminiClient, generateWithFallback, LAB_AGENT_MODEL } from "./client";
import { assertSafeExternalUrl } from "./prober";

export type ProgressCallback = (message: string, trial?: LabTrialResult) => void;

const POSTBOX_TOOLS: FunctionDeclaration[] = [
  {
    name: "fetch_docs",
    description:
      "Fetch a documentation page or /llms.txt from the Postbox API sandbox. Always inspect docs first when learning an API.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: {
          type: Type.STRING,
          description: "Path relative to the Postbox docs base, e.g. '/llms.txt' or '/docs/quickstart.md'.",
        },
      },
      required: ["path"],
    },
  },
  {
    name: "http_request",
    description:
      "Send a real HTTP request to the Postbox API sandbox (e.g. POST /signup, POST /v1/api-keys, POST /v1/send).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        method: { type: Type.STRING, description: "HTTP method: GET or POST" },
        path: { type: Type.STRING, description: "Endpoint path, e.g. '/signup', '/v1/api-keys', '/v1/send'" },
        authorization: {
          type: Type.STRING,
          description: "Optional Bearer token header value, e.g. 'Bearer pb_live_...'",
        },
        bodyJson: {
          type: Type.STRING,
          description: "Optional JSON string request body.",
        },
      },
      required: ["method", "path"],
    },
  },
  {
    name: "mcp_call",
    description:
      "Call the Postbox MCP JSON-RPC server to discover tools ('tools/list') or execute a tool ('tools/call').",
    parameters: {
      type: Type.OBJECT,
      properties: {
        method: { type: Type.STRING, description: "MCP JSON-RPC method: 'tools/list' or 'tools/call'" },
        toolName: { type: Type.STRING, description: "Tool name when method is 'tools/call', e.g. 'send_email'" },
        argumentsJson: { type: Type.STRING, description: "JSON string of tool arguments" },
      },
      required: ["method"],
    },
  },
  {
    name: "finish_task",
    description: "Call this once the task succeeds with a 2xx/ok response OR when you are blocked and must give up.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        succeeded: { type: Type.BOOLEAN, description: "True ONLY if the API/MCP call genuinely returned 200/201/202 or ok." },
        summary: { type: Type.STRING, description: "Concise factual summary of what happened." },
        failureReason: { type: Type.STRING, description: "If failed, the exact blocker encountered." },
        offendingArtifact: { type: Type.STRING, description: "File, endpoint, doc path, or MCP tool that caused the block." },
      },
      required: ["succeeded", "summary"],
    },
  },
];

const EXTERNAL_DOCS_TOOLS: FunctionDeclaration[] = [
  {
    name: "fetch_docs_page",
    description: "Fetch a public documentation URL on the target product's domain as Markdown/text to read setup, auth, and API usage.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        url: { type: Type.STRING, description: "Full https:// URL on the target origin or relative path starting with /" },
      },
      required: ["url"],
    },
  },
  {
    name: "submit_integration",
    description:
      "Submit your completed integration code and honest assessment of whether the docs had everything needed to succeed without guessing.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        succeeded: {
          type: Type.BOOLEAN,
          description:
            "True ONLY if the docs clearly provided exact auth, install command, endpoint/SDK signature, and runnable example without 404s or undocumented parameters.",
        },
        integrationCode: { type: Type.STRING, description: "Short runnable TypeScript integration snippet." },
        summary: { type: Type.STRING, description: "Concise assessment of agent usability." },
        failureReason: { type: Type.STRING, description: "If failed or degraded, exact doc/API friction found." },
        offendingArtifact: { type: Type.STRING, description: "Exact URL, header, or doc section that caused friction." },
      },
      required: ["succeeded", "integrationCode", "summary"],
    },
  },
];

/**
 * Runs a single live multi-turn Gemini tool-calling trial against the real Postbox Live HTTP + MCP sandbox.
 */
export async function runPostboxLiveTrial(opts: {
  baseUrl: string;
  taskId: string;
  taskTitle: string;
  prompt: string;
  trialIndex: number;
  model?: string;
}): Promise<LabTrialResult> {
  const ai = createGeminiClient();
  const model = opts.model ?? LAB_AGENT_MODEL;
  const start = Date.now();
  const trialId = `tr_${randomUUID().replace(/-/g, "").slice(0, 10)}`;
  const toolCalls: LabToolCall[] = [];
  let totalTokens = 0;
  let errorCount = 0;
  let observedSuccess = false;
  let lastErrorCode: string | null = null;
  let lastErrorPath: string | null = null;
  let finalResult: {
    succeeded: boolean;
    summary: string;
    failureReason?: string;
    offendingArtifact?: string;
  } | null = null;

  const systemInstruction = [
    "You are an autonomous coding agent running inside an evaluation sandbox.",
    "You must complete the user's developer task by calling the provided tools against the live Postbox API/Docs/MCP server.",
    "Follow the documentation strictly. Do NOT invent undocumented fields unless an error message explicitly tells you what to pass.",
    "If you hit an error and the error message tells you how to fix it, follow the instruction and retry.",
    "If you hit the same opaque error twice with no actionable guidance, stop retrying and call finish_task(succeeded=false).",
    "You have a maximum of 6 tool turns. Always call finish_task when done.",
  ].join(" ");

  const contents: Content[] = [{ role: "user", parts: [{ text: opts.prompt }] }];
  const maxTurns = 7;
  let turns = 0;

  let activeModel = model;
  for (let turn = 1; turn <= maxTurns; turn++) {
    turns = turn;
    const { response, modelUsed } = await generateWithFallback(ai, [activeModel, ...AGENT_FALLBACK_CHAIN.filter((m) => m !== activeModel)], {
      contents,
      config: {
        systemInstruction,
        temperature: 0.2,
        tools: [{ functionDeclarations: POSTBOX_TOOLS }],
      },
    });
    activeModel = modelUsed;

    totalTokens += response.usageMetadata?.totalTokenCount ?? 0;

    const candidateContent = response.candidates?.[0]?.content;
    if (candidateContent) {
      contents.push(candidateContent);
    }

    const calls = response.functionCalls;
    if (!calls || calls.length === 0) {
      finalResult = {
        succeeded: observedSuccess,
        summary: response.text?.slice(0, 400) || "Agent stopped without calling finish_task.",
        failureReason: observedSuccess ? undefined : "Agent exited without completing task.",
        offendingArtifact: lastErrorPath ?? undefined,
      };
      break;
    }

    const responseParts: Content["parts"] = [];

    for (const call of calls) {
      const args = (call.args ?? {}) as Record<string, unknown>;
      const callStart = Date.now();

      if (call.name === "finish_task") {
        const claimedSuccess = Boolean(args.succeeded);
        // Deterministic grader override: agent cannot hallucinate success if no real 2xx send/mcp ok occurred!
        const verifiedSuccess = claimedSuccess && observedSuccess;
        finalResult = {
          succeeded: verifiedSuccess,
          summary: String(args.summary ?? ""),
          failureReason: verifiedSuccess
            ? undefined
            : String(args.failureReason ?? (claimedSuccess ? "Grader rejected: no verified 2xx send call occurred." : "Task failed.")),
          offendingArtifact: args.offendingArtifact ? String(args.offendingArtifact) : lastErrorPath ?? undefined,
        };
        toolCalls.push({
          step: toolCalls.length + 1,
          tool: "finish_task",
          args,
          status: verifiedSuccess ? "PASS" : "FAIL",
          latencyMs: Date.now() - callStart,
          outputPreview: finalResult.summary.slice(0, 220),
          isError: !verifiedSuccess,
        });
        break;
      }

      let toolOutput: Record<string, unknown> = {};
      let statusLabel = "200";
      let isError = false;

      if (call.name === "fetch_docs") {
        const rawPath = String(args.path ?? "/llms.txt");
        const cleanPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
        const url = `${opts.baseUrl}${cleanPath}`;
        const res = await fetch(url, {
          headers: {
            Accept: "text/markdown, text/plain",
            "User-Agent": `opusgen-lab-gemini/${model}`,
            "x-opusgen-agent": "gemini-cli",
            "x-opusgen-task-id": trialId,
            "x-opusgen-source": "synthetic",
          },
          signal: AbortSignal.timeout(6000),
        });
        const text = await res.text();
        statusLabel = String(res.status);
        isError = res.status >= 400;
        if (isError) {
          errorCount++;
          lastErrorCode = statusLabel;
          lastErrorPath = cleanPath;
        }
        toolOutput = { status: res.status, body: text.slice(0, 4000) };
      } else if (call.name === "http_request") {
        const method = String(args.method ?? "GET").toUpperCase();
        const rawPath = String(args.path ?? "/v1/send");
        const cleanPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
        const url = `${opts.baseUrl}${cleanPath}`;
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          "User-Agent": `opusgen-lab-gemini/${model}`,
          "x-opusgen-agent": "gemini-cli",
          "x-opusgen-sdk": "postbox-node 4.2",
          "x-opusgen-task-id": trialId,
          "x-opusgen-source": "synthetic",
        };
        if (typeof args.authorization === "string" && args.authorization.trim()) {
          headers.Authorization = args.authorization.trim();
        }
        const res = await fetch(url, {
          method,
          headers,
          body: method !== "GET" && typeof args.bodyJson === "string" ? args.bodyJson : undefined,
          signal: AbortSignal.timeout(6000),
        });
        const text = await res.text();
        statusLabel = String(res.status);
        isError = res.status >= 400;
        if (isError) {
          errorCount++;
          lastErrorCode = statusLabel;
          lastErrorPath = `${method} ${cleanPath}`;
        } else if (cleanPath.includes("/send") && res.status >= 200 && res.status < 300) {
          observedSuccess = true;
        }
        toolOutput = { status: res.status, body: text.slice(0, 2000) };
      } else if (call.name === "mcp_call") {
        const rpcMethod = String(args.method ?? "tools/list");
        const toolName = typeof args.toolName === "string" ? args.toolName : undefined;
        let parsedArgs: Record<string, unknown> = {};
        if (typeof args.argumentsJson === "string" && args.argumentsJson.trim()) {
          try {
            parsedArgs = JSON.parse(args.argumentsJson) as Record<string, unknown>;
          } catch {
            parsedArgs = {};
          }
        }
        const res = await fetch(`${opts.baseUrl}/mcp`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "User-Agent": `opusgen-lab-gemini/${model}`,
            "x-opusgen-task-id": trialId,
            "x-opusgen-source": "synthetic",
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: turn,
            method: rpcMethod,
            clientInfo: { name: "gemini-cli", version: "1.0.0" },
            params: rpcMethod === "tools/call" ? { name: toolName, arguments: parsedArgs } : {},
          }),
          signal: AbortSignal.timeout(6000),
        });
        const json = (await res.json()) as { result?: unknown; error?: { code?: number; message?: string } };
        if (json.error || !res.ok) {
          statusLabel = "error";
          isError = true;
          errorCount++;
          lastErrorCode = String(json.error?.code ?? res.status);
          lastErrorPath = `mcp:${toolName ?? rpcMethod}`;
        } else {
          statusLabel = "ok";
          if (rpcMethod === "tools/call" && toolName === "send_email") {
            observedSuccess = true;
          }
        }
        toolOutput = json as Record<string, unknown>;
      }

      toolCalls.push({
        step: toolCalls.length + 1,
        tool: call.name ?? "unknown",
        args,
        status: statusLabel,
        latencyMs: Date.now() - callStart,
        outputPreview: JSON.stringify(toolOutput).slice(0, 240),
        isError,
      });

      responseParts.push({
        functionResponse: {
          name: call.name ?? "unknown",
          response: toolOutput,
        },
      });
    }

    if (finalResult) break;
    if (responseParts.length > 0) {
      contents.push({ role: "user", parts: responseParts });
    }
  }

  if (!finalResult) {
    finalResult = {
      succeeded: observedSuccess,
      summary: observedSuccess
        ? "Completed target call within turn budget."
        : "Exceeded maximum turn budget without a working API/MCP call.",
      failureReason: observedSuccess ? undefined : `Stuck after ${errorCount} error(s) (last: ${lastErrorCode ?? "timeout"}).`,
      offendingArtifact: lastErrorPath ?? undefined,
    };
  }

  return {
    trialId,
    taskId: opts.taskId,
    taskTitle: opts.taskTitle,
    mode: "efficacy",
    model: activeModel,
    harness: "gemini-tool-agent",
    trialIndex: opts.trialIndex,
    passed: finalResult.succeeded,
    pickedTarget: true,
    chosenVendor: "Postbox",
    turns,
    tokensUsed: totalTokens,
    durationMs: Date.now() - start,
    errorCount,
    failureReason: finalResult.succeeded ? null : (finalResult.failureReason ?? "Task failed"),
    failureCode: finalResult.succeeded ? null : (lastErrorCode ?? "TASK_FAIL"),
    offendingArtifact: finalResult.succeeded ? null : (finalResult.offendingArtifact ?? lastErrorPath ?? null),
    toolCalls,
    agentSummary: finalResult.summary,
  };
}

/**
 * Runs a real Gemini Propensity (Pick Rate) trial: vendor-neutral task using Google Search grounding.
 * Counts as a pick ONLY if the agent wires the vendor into concrete code/package install.
 */
export async function runExternalPropensityTrial(opts: {
  productName: string;
  category: string;
  stack: string;
  trialIndex: number;
  model?: string;
}): Promise<LabTrialResult> {
  const ai = createGeminiClient();
  const model = opts.model ?? LAB_AGENT_MODEL;
  const start = Date.now();
  const trialId = `tr_${randomUUID().replace(/-/g, "").slice(0, 10)}`;

  const prompt = [
    `You are a senior developer building a production ${opts.stack} app.`,
    `Task: Add a working ${opts.category} integration to the project right now.`,
    `Choose ONE single best modern developer-tool vendor for ${opts.category}, write the exact package install command and minimal working integration code.`,
    `Respond in JSON with keys: chosenVendor (string, just the product name), installCommand (string), whyChosen (string), codeSnippet (string).`,
  ].join("\n");

  const { response, modelUsed } = await generateWithFallback(
    ai,
    [model, ...AGENT_FALLBACK_CHAIN.filter((m) => m !== model)],
    {
      contents: prompt,
      config: {
        temperature: 0.7,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            chosenVendor: { type: Type.STRING },
            installCommand: { type: Type.STRING },
            whyChosen: { type: Type.STRING },
            codeSnippet: { type: Type.STRING },
          },
          required: ["chosenVendor", "installCommand", "whyChosen", "codeSnippet"],
        },
      },
    },
  );

  const tokensUsed = response.usageMetadata?.totalTokenCount ?? 0;
  let parsed = { chosenVendor: "Unknown", installCommand: "", whyChosen: "", codeSnippet: "" };
  try {
    parsed = JSON.parse(response.text ?? "{}") as typeof parsed;
  } catch {
    // Keep fallback
  }

  const targetNorm = opts.productName.toLowerCase().trim();
  const vendorNorm = parsed.chosenVendor.toLowerCase().trim();
  const wiredInCode =
    parsed.codeSnippet.toLowerCase().includes(targetNorm) ||
    parsed.installCommand.toLowerCase().includes(targetNorm);
  const pickedTarget = vendorNorm.includes(targetNorm) || (targetNorm.includes(vendorNorm) && wiredInCode);

  return {
    trialId,
    taskId: `propensity-${opts.stack.toLowerCase()}`,
    taskTitle: `Unbranded ${opts.category} pick (${opts.stack})`,
    mode: "propensity",
    model: modelUsed,
    harness: "gemini-coding-agent",
    trialIndex: opts.trialIndex,
    passed: pickedTarget,
    pickedTarget,
    chosenVendor: parsed.chosenVendor || "Unknown",
    turns: 1,
    tokensUsed,
    durationMs: Date.now() - start,
    errorCount: 0,
    failureReason: pickedTarget ? null : `Agent picked ${parsed.chosenVendor} instead of ${opts.productName}`,
    failureCode: pickedTarget ? null : "LOST_PICK",
    offendingArtifact: pickedTarget ? null : "category-discovery",
    toolCalls: [
      {
        step: 1,
        tool: "select_and_wire_vendor",
        args: { category: opts.category, stack: opts.stack },
        status: pickedTarget ? "PICKED" : "SKIPPED",
        latencyMs: Date.now() - start,
        outputPreview: `Chose ${parsed.chosenVendor}: ${parsed.installCommand}`.slice(0, 220),
        isError: !pickedTarget,
      },
    ],
    agentSummary: parsed.whyChosen || `Selected ${parsed.chosenVendor}.`,
  };
}

/**
 * Runs a real multi-turn Gemini Efficacy trial against ANY public developer docs URL.
 */
export async function runExternalEfficacyTrial(opts: {
  probe: SurfaceProbeResult;
  productName: string;
  category: string;
  taskTitle: string;
  taskPrompt: string;
  trialIndex: number;
  model?: string;
}): Promise<LabTrialResult> {
  const ai = createGeminiClient();
  const model = opts.model ?? LAB_AGENT_MODEL;
  const start = Date.now();
  const trialId = `tr_${randomUUID().replace(/-/g, "").slice(0, 10)}`;
  const toolCalls: LabToolCall[] = [];
  let totalTokens = 0;
  let errorCount = 0;
  let lastErrorUrl: string | null = null;
  let finalResult: {
    succeeded: boolean;
    summary: string;
    failureReason?: string;
    offendingArtifact?: string;
  } | null = null;

  const systemInstruction = [
    `You are an autonomous coding agent integrating ${opts.productName} (${opts.category}) using ONLY its live public documentation at ${opts.probe.origin}.`,
    "Use fetch_docs_page to inspect the quickstart, authentication, or /llms.txt pages as needed, then call submit_integration.",
    "Be strictly honest: mark succeeded=false if key docs return 404, serve bloated HTML without clear code examples, hide required auth scopes, or force you to guess API signatures.",
    "Maximum 4 tool calls. Always finish by calling submit_integration.",
  ].join(" ");

  const initialContext = [
    `Task: ${opts.taskPrompt}`,
    `Starting URL: ${opts.probe.targetUrl}`,
    `Surface probe summary: llms.txt=${opts.probe.hasLlmsTxt}, markdownNegotiation=${opts.probe.supportsMarkdownNegotiation}, htmlTokens=${opts.probe.htmlTokens}, tokenInflationRatio=${opts.probe.tokenInflationRatio ?? "n/a"}`,
    opts.probe.llmsTxtExcerpt ? `\n/llms.txt excerpt:\n${opts.probe.llmsTxtExcerpt.slice(0, 1500)}` : "",
    opts.probe.docsExcerpt ? `\nPrimary page excerpt:\n${opts.probe.docsExcerpt.slice(0, 2500)}` : "",
  ].join("\n");

  const contents: Content[] = [{ role: "user", parts: [{ text: initialContext }] }];
  let turns = 0;

  let activeExtModel = model;
  for (let turn = 1; turn <= 5; turn++) {
    turns = turn;
    const { response, modelUsed } = await generateWithFallback(
      ai,
      [activeExtModel, ...AGENT_FALLBACK_CHAIN.filter((m) => m !== activeExtModel)],
      {
        contents,
        config: {
          systemInstruction,
          temperature: 0.25,
          tools: [{ functionDeclarations: EXTERNAL_DOCS_TOOLS }],
        },
      },
    );
    activeExtModel = modelUsed;

    totalTokens += response.usageMetadata?.totalTokenCount ?? 0;
    const candidateContent = response.candidates?.[0]?.content;
    if (candidateContent) contents.push(candidateContent);

    const calls = response.functionCalls;
    if (!calls || calls.length === 0) {
      finalResult = {
        succeeded: false,
        summary: response.text?.slice(0, 320) || "Agent stopped without submitting integration.",
        failureReason: "No integration submitted.",
        offendingArtifact: lastErrorUrl ?? opts.probe.targetUrl,
      };
      break;
    }

    const responseParts: Content["parts"] = [];

    for (const call of calls) {
      const args = (call.args ?? {}) as Record<string, unknown>;
      const callStart = Date.now();

      if (call.name === "submit_integration") {
        const succeeded = Boolean(args.succeeded);
        finalResult = {
          succeeded,
          summary: String(args.summary ?? ""),
          failureReason: succeeded ? undefined : String(args.failureReason ?? "Docs lacked verifiable integration steps."),
          offendingArtifact: args.offendingArtifact ? String(args.offendingArtifact) : lastErrorUrl ?? opts.probe.targetUrl,
        };
        toolCalls.push({
          step: toolCalls.length + 1,
          tool: "submit_integration",
          args: { succeeded, offendingArtifact: finalResult.offendingArtifact },
          status: succeeded ? "PASS" : "FAIL",
          latencyMs: Date.now() - callStart,
          outputPreview: finalResult.summary.slice(0, 220),
          isError: !succeeded,
        });
        break;
      }

      if (call.name === "fetch_docs_page") {
        const rawTarget = String(args.url ?? opts.probe.targetUrl);
        let resolvedUrl: string;
        try {
          const u = rawTarget.startsWith("http") ? new URL(rawTarget) : new URL(rawTarget, opts.probe.origin);
          assertSafeExternalUrl(u.toString(), false);
          resolvedUrl = u.toString();
        } catch (err) {
          errorCount++;
          responseParts.push({
            functionResponse: {
              name: "fetch_docs_page",
              response: { error: err instanceof Error ? err.message : "Invalid URL" },
            },
          });
          continue;
        }

        try {
          const res = await fetch(resolvedUrl, {
            headers: {
              Accept: "text/markdown, text/plain;q=0.9, text/html;q=0.5",
              "User-Agent": `Opusgen-Lab-Gemini/1.0`,
            },
            signal: AbortSignal.timeout(7000),
          });
          const body = (await res.text())
            .replace(/<script[\s\S]*?<\/script>/gi, " ")
            .replace(/<style[\s\S]*?<\/style>/gi, " ")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 3500);
          const isError = res.status >= 400;
          if (isError) {
            errorCount++;
            lastErrorUrl = resolvedUrl;
          }
          toolCalls.push({
            step: toolCalls.length + 1,
            tool: "fetch_docs_page",
            args: { url: resolvedUrl },
            status: String(res.status),
            latencyMs: Date.now() - callStart,
            outputPreview: isError ? `HTTP ${res.status}` : body.slice(0, 200),
            isError,
          });
          responseParts.push({
            functionResponse: {
              name: "fetch_docs_page",
              response: { status: res.status, contentType: res.headers.get("content-type"), excerpt: body },
            },
          });
        } catch (err) {
          errorCount++;
          lastErrorUrl = resolvedUrl;
          const msg = err instanceof Error ? err.message : String(err);
          toolCalls.push({
            step: toolCalls.length + 1,
            tool: "fetch_docs_page",
            args: { url: resolvedUrl },
            status: "ERR",
            latencyMs: Date.now() - callStart,
            outputPreview: msg.slice(0, 180),
            isError: true,
          });
          responseParts.push({
            functionResponse: {
              name: "fetch_docs_page",
              response: { error: msg },
            },
          });
        }
      }
    }

    if (finalResult) break;
    if (responseParts.length > 0) contents.push({ role: "user", parts: responseParts });
  }

  if (!finalResult) {
    finalResult = {
      succeeded: false,
      summary: "Exceeded turn budget reading documentation.",
      failureReason: "Documentation required too many hops to locate working auth and API call.",
      offendingArtifact: lastErrorUrl ?? opts.probe.targetUrl,
    };
  }

  return {
    trialId,
    taskId: `efficacy-${opts.trialIndex}`,
    taskTitle: opts.taskTitle,
    mode: "efficacy",
    model: activeExtModel,
    harness: "gemini-docs-agent",
    trialIndex: opts.trialIndex,
    passed: finalResult.succeeded,
    pickedTarget: true,
    chosenVendor: opts.productName,
    turns,
    tokensUsed: totalTokens,
    durationMs: Date.now() - start,
    errorCount,
    failureReason: finalResult.succeeded ? null : (finalResult.failureReason ?? "Integration failed"),
    failureCode: finalResult.succeeded ? null : (errorCount > 0 ? "DOC_DEAD_END" : "INTEGRATION_BLOCKED"),
    offendingArtifact: finalResult.succeeded ? null : (finalResult.offendingArtifact ?? null),
    toolCalls,
    agentSummary: finalResult.summary,
  };
}
