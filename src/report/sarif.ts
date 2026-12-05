import { RULES } from "../rules/index.js";
import type { Finding, ScanResult, Severity } from "../types.js";
import { REPO_URL, ruleDocUrl } from "../version.js";

const LEVELS: Record<Severity, "error" | "warning" | "note"> = {
  critical: "error",
  high: "error",
  medium: "warning",
  low: "note",
};

/** GitHub code scanning reads this property to set its own severity label. */
const SECURITY_SEVERITY: Record<Severity, string> = {
  critical: "9.5",
  high: "8.0",
  medium: "5.0",
  low: "2.0",
};

const INDENT = 2;

function toResult(f: Finding): Record<string, unknown> {
  return {
    ruleId: f.ruleId,
    level: LEVELS[f.severity],
    message: { text: f.message },
    locations: [
      {
        physicalLocation: {
          artifactLocation: { uri: f.file },
          region: { startLine: Math.max(1, f.line) },
        },
      },
    ],
    ...(f.suppressed
      ? { suppressions: [{ kind: f.suppressed.source === "inline" ? "inSource" : "external", justification: f.suppressed.reason }] }
      : {}),
  };
}

export function renderSarif(result: ScanResult): string {
  const sarif = {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "PluginGrade",
            version: result.tool.version,
            informationUri: REPO_URL,
            rules: RULES.map((r) => ({
              id: r.id,
              name: r.title,
              shortDescription: { text: r.title },
              fullDescription: { text: r.risk },
              help: { text: r.fix },
              helpUri: ruleDocUrl(r.id),
              defaultConfiguration: { level: LEVELS[r.severity] },
              properties: { tags: ["security"], "security-severity": SECURITY_SEVERITY[r.severity] },
            })),
          },
        },
        results: result.findings.map(toResult),
      },
    ],
  };
  return JSON.stringify(sarif, null, INDENT) + "\n";
}
