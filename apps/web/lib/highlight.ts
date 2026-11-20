// Server-only: Shiki runs at build time and ships zero client JavaScript.
import { color } from "@ledgerline/tokens";
import { createHighlighterCore, type HighlighterCore, type ThemeRegistration } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

export type CodeLang = "ts" | "python";

const THEME = "opusgen-ink";

// Every token color passes 4.5:1 on ink. Monochrome on purpose: red means failure on this
// page, so strings and numbers never wear it.
const theme: ThemeRegistration = {
  name: THEME,
  type: "dark",
  colors: {
    "editor.background": color.ink,
    "editor.foreground": color.paper,
  },
  settings: [
    { settings: { foreground: color.paper, background: color.ink } },
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: color.mist, fontStyle: "italic" } },
    {
      scope: ["keyword", "storage", "storage.type", "storage.modifier", "keyword.control", "keyword.operator.new"],
      settings: { foreground: color.mist },
    },
    { scope: ["string", "string.quoted", "string.template", "punctuation.definition.string"], settings: { foreground: color.dataGrey } },
    { scope: ["constant.numeric", "constant.language"], settings: { foreground: color.paper } },
    { scope: ["punctuation", "meta.brace", "keyword.operator"], settings: { foreground: color.mist } },
  ],
};

let highlighter: Promise<HighlighterCore> | undefined;

function getHighlighter() {
  highlighter ??= createHighlighterCore({
    themes: [theme],
    langs: [import("shiki/langs/typescript.mjs"), import("shiki/langs/python.mjs")],
    engine: createJavaScriptRegexEngine(),
  });
  return highlighter;
}

export async function highlight(code: string, lang: CodeLang) {
  const shiki = await getHighlighter();
  return shiki.codeToHtml(code, { lang: lang === "ts" ? "typescript" : "python", theme: THEME });
}
