// Fix pull requests Opusgen opened against Postbox's repos. #214 is the landing page's PR.
// #215 and #216 don't exist until someone drafts them from a failure cluster in the demo.
// History (#198, #203, #209) explains the lab's trend line. Repos and code are fictional.

import { landing } from "@/content/landing";
import type { Cause } from "@/lib/demo/model";
import { at } from "@/lib/demo/time";

const { pr, check } = landing.how.chapters.fix.visual;

export type DiffLine = { kind: "context" | "add" | "remove"; text: string; old?: number; new?: number };
export type DiffFile = { path: string; additions: number; deletions: number; lines: readonly DiffLine[] };

export type FixCopy = {
  number: string;
  title: string;
  repo: string;
  branch: string;
  cause: Cause | null;
  body: string;
  files: readonly DiffFile[];
  /** Fixed history. Open and draftable fixes get their status from the demo's state. */
  status: "open" | "merged" | "closed" | "draft";
  openedAt: number;
  closedAt?: number;
  /** Lab success on main and on the preview, in percent, for fixes with fixed results. */
  before?: number;
  after?: number;
  previewRuns: number;
  note?: string;
};

export const fixes: readonly FixCopy[] = [
  {
    number: pr.number.slice(1),
    title: pr.title,
    repo: pr.repo,
    branch: "opusgen/403-missing-scope",
    cause: "403-on-first-send",
    body:
      "Agents that create a key and send right away get `403 Forbidden`. Nothing in the response says which scope is missing, so they retry with the same key and leave. This names the scope and links to the page that adds it.",
    files: [
      {
        path: pr.file,
        additions: 1,
        deletions: 1,
        lines: [
          { kind: "context", text: "export function forbidden(key: ApiKey, needed: Scope) {", old: 45, new: 45 },
          { kind: "context", text: '  log.warn("key_missing_scope", { key: key.id, needed });', old: 46, new: 46 },
          { kind: "context", text: "", old: 47, new: 47 },
          { kind: "remove", text: `  ${pr.removed}`, old: pr.line },
          { kind: "add", text: `  ${pr.added}`, new: pr.line },
          { kind: "context", text: "}", old: 49, new: 49 },
        ],
      },
      {
        path: "docs/errors/403.md",
        additions: 5,
        deletions: 0,
        lines: [
          { kind: "context", text: "A 403 means the key isn't allowed to make this request.", old: 7, new: 7 },
          { kind: "context", text: "", old: 8, new: 8 },
          { kind: "add", text: "## Missing scope", new: 9 },
          { kind: "add", text: "", new: 10 },
          { kind: "add", text: "New keys can read but not send. Add the `send:email` scope to the key", new: 11 },
          { kind: "add", text: 'at /settings/keys, or create it with `scopes: ["send:email"]`.', new: 12 },
          { kind: "add", text: "", new: 13 },
        ],
      },
    ],
    status: "open",
    openedAt: at(10, 9, 6, 41, 12),
    before: landing.how.chapters.fix.visual.before,
    after: landing.how.chapters.fix.visual.after,
    previewRuns: Number.parseInt(check.detail, 10),
  },
  {
    number: "215",
    title: "Update the quickstart to postbox-node 4",
    repo: "postbox/docs",
    branch: "opusgen/quickstart-node-4",
    cause: "deprecated-sdk-call",
    body:
      "The quickstart calls `postbox.send(to, html)`, which postbox-node 4.0 removed. Agents copy it and the build fails before they reach the API. This updates the example and notes the change on the Node SDK page.",
    files: [
      {
        path: "docs/quickstart.md",
        additions: 1,
        deletions: 1,
        lines: [
          { kind: "context", text: 'import { Postbox } from "postbox";', old: 29, new: 29 },
          { kind: "context", text: "const postbox = new Postbox(process.env.POSTBOX_KEY);", old: 30, new: 30 },
          { kind: "remove", text: "await postbox.send(to, html);", old: 31 },
          { kind: "add", text: "await postbox.emails.send({ to, subject, html });", new: 31 },
        ],
      },
      {
        path: "docs/sdks/node.md",
        additions: 2,
        deletions: 0,
        lines: [
          { kind: "context", text: "## Upgrading to 4.0", old: 52, new: 52 },
          { kind: "add", text: "", new: 53 },
          { kind: "add", text: "`postbox.send()` was removed in 4.0. Use `postbox.emails.send()`.", new: 54 },
        ],
      },
    ],
    status: "draft",
    openedAt: 0,
    previewRuns: 200,
  },
  {
    number: "216",
    title: "Accept one address or a list in send_email",
    repo: "postbox/mcp",
    branch: "opusgen/send-email-to-string",
    cause: "mcp-schema-mismatch",
    body:
      "Agents call send_email with one address as a string. The schema only accepts an array, and the validation error doesn't say so. This accepts both and describes the field.",
    files: [
      {
        path: "mcp/tools/send-email.ts",
        additions: 2,
        deletions: 1,
        lines: [
          { kind: "context", text: "inputSchema: {", old: 10, new: 10 },
          { kind: "context", text: "  from: z.string().email().optional(),", old: 11, new: 11 },
          { kind: "remove", text: "  to: z.array(z.string().email()),", old: 12 },
          { kind: "add", text: "  to: z.union([z.string().email(), z.array(z.string().email())])", new: 12 },
          { kind: "add", text: '    .describe("One address, or a list of up to 50"),', new: 13 },
        ],
      },
    ],
    status: "draft",
    openedAt: 0,
    previewRuns: 200,
  },
  {
    number: "209",
    title: "Rename send_email tool parameters",
    repo: "postbox/mcp",
    branch: "opusgen/send-email-params",
    cause: null,
    body: "Renames `to` to `recipients` in the MCP tool, to match the REST API.",
    files: [],
    status: "closed",
    openedAt: at(9, 28, 7, 2, 40),
    closedAt: at(9, 28, 9, 15, 0),
    before: 74,
    after: 74,
    previewRuns: 200,
    note: "Closed. The lab showed no lift on the preview, so it would have shipped churn for nothing.",
  },
  {
    number: "203",
    title: "Add examples to the MCP tool descriptions",
    repo: "postbox/mcp",
    branch: "opusgen/mcp-examples",
    cause: null,
    body: "Adds a one-line example call to each tool description. Agents stopped guessing argument names.",
    files: [],
    status: "merged",
    openedAt: at(9, 24, 6, 55, 8),
    closedAt: at(9, 25, 15, 41, 0),
    before: 70,
    after: 74,
    previewRuns: 200,
  },
  {
    number: "198",
    title: "Serve every docs page as Markdown",
    repo: "postbox/docs",
    branch: "opusgen/docs-markdown",
    cause: null,
    body: "Serves `/docs/*.md` next to each HTML page and lists them in `/llms.txt`. Agents were running out of context on the HTML.",
    files: [],
    status: "merged",
    openedAt: at(9, 17, 7, 12, 30),
    closedAt: at(9, 18, 15, 20, 0),
    before: 62,
    after: 70,
    previewRuns: 200,
  },
];

export const fixByNumber = new Map(fixes.map((fix) => [fix.number, fix]));
export const fixByCause = new Map(fixes.filter((fix) => fix.cause).map((fix) => [fix.cause as Cause, fix]));
