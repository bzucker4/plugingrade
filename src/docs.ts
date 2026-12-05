import { POINTS_LOST } from "./score.js";
import type { Rule } from "./types.js";

const FENCE = "```";

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** The Markdown page for one rule. Generated: run `npm run docs` after changing a rule. */
export function renderRuleDoc(rule: Rule): string {
  return [
    `# ${rule.id}: ${rule.title}`,
    "",
    `**Severity:** ${capitalize(rule.severity)} (costs ${POINTS_LOST[rule.severity]} points${rule.severity === "critical" ? " and means an F" : ""})`,
    "",
    "## Why it matters",
    "",
    rule.risk,
    "",
    "## What it looks like",
    "",
    FENCE,
    rule.example,
    FENCE,
    "",
    "## How to fix it",
    "",
    rule.fix,
    "",
    "## Silencing it",
    "",
    "If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:",
    "",
    `- In Markdown or scripts, put \`plugingrade-ignore ${rule.id}: <reason>\` in a comment on the line or the line above.`,
    `- For JSON files, add \`{ "rule": "${rule.id}", "path": "<file or glob>", "reason": "<reason>" }\` to the \`ignore\` list in \`.plugingrade.json\`.`,
    "",
    "Silenced findings cost no points, but the report and badge count them.",
    "",
  ].join("\n");
}

export function renderRuleIndex(rules: Rule[]): string {
  return [
    "# PluginGrade rules",
    "",
    "Generated from the rule definitions in `src/rules/`. Run `npm run docs` after changing a rule.",
    "",
    "| ID | Severity | Rule |",
    "| --- | --- | --- |",
    ...rules.map((r) => `| [${r.id}](${r.id}.md) | ${capitalize(r.severity)} | ${r.title} |`),
    "",
  ].join("\n");
}
