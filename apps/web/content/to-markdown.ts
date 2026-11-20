// Renders landing.ts as Markdown. The one function behind /index.md, /llms-full.txt and
// Agent View, so the page humans see and the page agents read can never drift apart.

import { landing, type SectionId } from "./landing";
import { getSource, sources, type SourceId } from "./sources";

export type MarkdownDocument = {
  markdown: string;
  /** Zero-based line index of each section's heading, for keeping scroll position in Agent View. */
  anchors: Partial<Record<SectionId, number>>;
};

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const ref = (id: SourceId) => `[^${getSource(id).n}]`;
/** In-page anchors become root-relative, so they resolve from /index.md too. */
const href = (target: string) => (target.startsWith("#") ? `/${target}` : target);
const row = (cells: (string | number)[]) => `| ${cells.join(" | ")} |`;
const table = (head: string[], rows: (string | number)[][]) => [row(head), row(head.map(() => "---")), ...rows.map(row)];

export function toMarkdown(): MarkdownDocument {
  const lines: string[] = [];
  const anchors: MarkdownDocument["anchors"] = {};
  const L = landing;
  const illustrative = `_${L.markdown.illustrative}._`;

  const blank = () => {
    if (lines.length > 0 && lines[lines.length - 1] !== "") lines.push("");
  };
  const block = (...content: string[]) => {
    blank();
    lines.push(...content);
  };
  const section = (id: SectionId, heading: string) => {
    blank();
    anchors[id] = lines.length;
    lines.push(heading);
  };

  // Hero
  lines.push(`# ${L.common.brand}`);
  block(`> ${L.meta.oneLine}`);

  const { hero } = L;
  section("hero", `## ${hero.title}`);
  block(hero.sub);
  block(`- [${hero.primaryCta.label}](${href(hero.primaryCta.href)})`, `- [${hero.secondaryCta.label}](${href(hero.secondaryCta.href)})`);
  block(hero.microcopy);
  block(`[${hero.kicker.text}: ${hero.kicker.action.toLowerCase()}](${href(hero.kicker.href)})`);

  const { app } = hero;
  block(`### ${app.workspace} · ${app.path.join(" · ")} (${L.markdown.illustrative}, ${app.range.toLowerCase()})`);
  block(...app.kpis.map((kpi) => `- ${kpi.label}: ${kpi.value} (${kpi.delta})`));
  block(`- ${app.failure.label}: ${app.failure.title}, ${app.failure.detail} (\`${app.failure.endpoint}\`)`);
  block(
    ...table(
      Object.values(app.stream.columns),
      app.stream.rows
        .slice(0, app.stream.visibleRows)
        .reverse()
        .map((r) => [r.time, `\`${r.agent}\``, r.surface, `\`${r.action}\``, r.status]),
    ),
  );
  const { agents } = L;
  block(`${agents.label}: ${agents.items.map((item) => `\`${item}\``).join(", ")}. ${agents.body}`);
  block(`${agents.terminal.title} (${L.markdown.illustrative}):`);
  block(
    "```text",
    ...agents.terminal.lines
      .slice(0, agents.terminal.visibleLines)
      .map((line) => `${line.time} agent=${line.agent} via=${line.via} conf=${line.conf} req="${line.request}"`),
    "```",
  );

  // The problem
  const { problem } = L;
  section("problem", `## ${problem.title}`);
  block(problem.body);
  block(
    `**${problem.dashboard.tool}:** ${problem.dashboard.value}. ${problem.dashboard.metrics.map((m) => `${m.label} ${m.value}`).join(" · ")}. ${problem.dashboard.statusLabel}: ${problem.dashboard.status}.`,
  );
  block(`**${problem.trace.title}** (\`${problem.trace.agent}\`, ${problem.trace.duration}):`);
  block(...table([L.markdown.tableTime, L.markdown.tableEvent], problem.trace.steps.map((step) => [step.t, `${step.label} (\`${step.detail}\`)`])));
  block(`**${problem.trace.outcome.value}.** ${problem.trace.outcome.sub}`);
  block(`_${problem.footnote}_`);

  // The shift
  const { shift } = L;
  section("shift", `## ${shift.title}`);
  block(shift.body);
  block(...shift.stats.map((stat) => `- **${stat.value}** ${stat.label}.${ref(stat.source)}`));
  const { chart } = shift;
  block(`### ${chart.figure} · ${chart.title}`);
  block(`${chart.sourceLine}${ref(chart.source)} ${chart.threshold.label} above ${chart.threshold.value}%.`);
  block(
    ...table(
      [chart.table.industry, chart.table.start, chart.table.end],
      chart.rows.map((r) => [r.industry, `${fmt.format(r.start)}%`, `${fmt.format(r.end)}%`]),
    ),
  );
  block(`${shift.discipline.text}${shift.discipline.sources.map(ref).join("")}`);

  // How it works
  const { how } = L;
  section("how", `## ${how.title}`);
  block(how.intro);
  const { engines } = how;
  block(
    `- **${engines.production.name}** (${engines.production.role.toLowerCase()}): ${engines.production.inputs.join(", ")}`,
    `- **${engines.lab.name}** (${engines.lab.role.toLowerCase()}): ${engines.lab.inputs.join(", ")}`,
    `- **${engines.diagnosis.name}**: ${engines.diagnosis.outputs.join(", ")}`,
  );

  const { identify, revenue, lab, fix } = how.chapters;
  block(`### ${identify.title}`);
  block(identify.body);
  block(...identify.points.map((point) => `- ${point.text}${"source" in point && point.source ? ref(point.source) : ""}`));
  block(
    `${illustrative} \`${identify.visual.request.method} ${identify.visual.request.path}\` → ${identify.visual.verdict.map((v) => `${v.label.toLowerCase()} \`${v.value}\``).join(", ")}, ${identify.visual.confidenceLabel.toLowerCase()} ${identify.visual.confidence}.`,
  );

  block(`### ${revenue.title}`);
  block(revenue.body);
  block(revenue.aside);
  block(`${revenue.visual.title}, ${revenue.visual.subtitle.toLowerCase()} (${L.markdown.illustrative}):`);
  block(
    ...table(
      [L.markdown.tableStep, ...Object.keys(revenue.visual.series).map((agent) => (agent === revenue.visual.all ? agent : `\`${agent}\``))],
      revenue.visual.steps.map((step, i) => [step, ...Object.values(revenue.visual.series).map((values) => fmt.format(values[i] ?? 0))]),
    ),
  );

  block(`### ${lab.title}`);
  block(lab.body);
  block(`${illustrative} ${lab.visual.grades.map((g) => `${g.label}: ${g.value}`).join(" · ")}.`);
  block(`**${lab.visual.clustersTitle}:**`);
  block(...lab.visual.clusters.map((c) => `- ${c.label}: ${c.pct}% (\`${c.cause}\`)`));

  block(`### ${fix.title}`);
  block(fix.body);
  const { pr } = fix.visual;
  block(`${illustrative} ${pr.repo} ${pr.number}: "${pr.title}" in \`${pr.file}\`.`);
  block("```diff", `- ${pr.removed}`, `+ ${pr.added}`, "```");
  block(`${fix.visual.metric}: ${fix.visual.before}% → ${fix.visual.after}%.`);

  for (const extra of how.extras) {
    block(`### ${extra.title}`);
    block(extra.body);
  }

  // Sample report
  const { report } = L;
  section("report", `## ${report.title}`);
  block(report.sub);
  block(`### ${report.label}`);
  for (const category of report.categories) {
    block(`#### ${category.label}`);
    block(
      ...table(
        [L.markdown.tableVendor, L.markdown.tableShare],
        [...category.vendors]
          .sort((a, b) => b.share - a.share)
          .map((v) => [v.you ? `${v.name} ${L.markdown.youMarker}` : v.name, `${v.share}%`]),
      ),
    );
    block(`**${report.successTitle}:** ${category.successWhenNamed}%`);
    block(`**${report.skippedTitle}:**`);
    block(...category.reasons.map((reason) => `- ${reason.text}: ${reason.pct}% ${report.runsSuffix}`));
    block(`**${report.fixTitle}:** ${category.fix}`);
  }
  block(`[${report.cta.label}](${href(report.cta.href)})`);

  // Install
  const { install } = L;
  section("install", `## ${install.title}`);
  block(install.sub);
  block(...install.steps.map((step, i) => `${i + 1}. **${step.title}.** ${step.body}`));
  for (const tab of install.tabs) {
    block(`#### ${tab.label}`);
    block(`\`\`\`${tab.lang === "ts" ? "ts" : "python"}`, ...tab.code.split("\n"), "```");
  }
  const { privacy } = install;
  block(`### ${privacy.title}`);
  block(`**${privacy.sees.label}:**`);
  block(...privacy.sees.items.map((item) => `- ${item}`));
  block(`**${privacy.never.label}:**`);
  block(...privacy.never.items.map((item) => `- ${item}`));
  block(privacy.neutral);
  block(privacy.security);

  // Pricing
  const { pricing } = L;
  section("pricing", `## ${pricing.title}`);
  block(`_${pricing.note}_`);
  block(
    ...table(
      [L.markdown.tableTier, L.markdown.tablePrice, L.markdown.tableFor, L.markdown.tableIncludes],
      pricing.tiers.map((tier) => [
        tier.featured ? `**${tier.name}** (${pricing.featuredLabel})` : tier.name,
        tier.price,
        tier.for,
        tier.includes.join(", "),
      ]),
    ),
  );

  // FAQ
  const { faq } = L;
  section("faq", `## ${faq.title}`);
  for (const item of faq.items) {
    block(`### ${item.q}`);
    block(item.a);
  }

  // Get the report
  const { getReport } = L;
  section("get-report", `## ${getReport.title}`);
  block(getReport.sub);
  block(`${getReport.includesTitle}:`);
  block(...getReport.includes.map((item) => `- ${item}`));
  block(`${L.markdown.fieldsTitle}:`);
  block(
    `- ${getReport.fields.email.label}`,
    `- ${getReport.fields.url.label}`,
    `- ${L.markdown.categoryPrefix}: ${getReport.fields.category.options.join(", ")}`,
  );
  block(`[${getReport.submit}](/#${getReport.id})`);
  block(`${getReport.legal.before}[${getReport.legal.link}](${getReport.legal.href})${getReport.legal.after}`);

  // Footer and sources
  const { footer } = L;
  section("footer", "---");
  block(`${L.common.brand}. ${footer.tagline}`);
  for (const column of footer.columns) {
    block(`**${column.title}:** ${column.links.map((link) => `[${link.label}](${href(link.href)})`).join(" · ")}`);
  }
  block(`${footer.agent.title}. ${footer.agent.body}`);
  block(...sources.map((source, i) => `[^${i + 1}]: ${source.publisher}, "${source.title}." ${source.url}`));

  return { markdown: `${lines.join("\n")}\n`, anchors };
}

export function markdownStats(markdown: string) {
  return {
    /** Rough token count: characters ÷ 4. */
    tokens: Math.round(markdown.length / 4),
    links: (markdown.match(/\]\(/g) ?? []).length + (markdown.match(/^\[\^\d+\]: .*https?:\/\//gm) ?? []).length,
  };
}

/** /llms.txt, in the llmstxt.org format. */
export function toLlmsTxt() {
  const L = landing;
  const item = (link: { label: string; href: string; note: string }) => `- [${link.label}](${link.href}): ${link.note}`;
  return [
    `# ${L.common.brand}`,
    "",
    `> ${L.meta.oneLine} ${L.hero.sub}`,
    "",
    L.hero.microcopy,
    "",
    `## ${L.llms.pagesTitle}`,
    "",
    ...L.llms.pages.map(item),
    "",
    `## ${L.llms.optionalTitle}`,
    "",
    ...L.llms.optional.map(item),
    "",
  ].join("\n");
}
