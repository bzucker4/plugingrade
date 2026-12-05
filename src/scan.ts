import { statSync } from "node:fs";
import { resolve } from "node:path";
import { loadConfig } from "./config.js";
import { discover } from "./discover.js";
import { applySuppressions } from "./ignore.js";
import { RULES } from "./rules/index.js";
import { score } from "./score.js";
import { SEVERITIES, ScanError, type Finding, type ScanResult } from "./types.js";
import { TOOL_NAME, VERSION } from "./version.js";

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

function compareFindings(a: Finding, b: Finding): number {
  const bySeverity = SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity);
  if (bySeverity !== 0) return bySeverity;
  if (a.file !== b.file) return a.file < b.file ? -1 : 1;
  return a.line - b.line || a.ruleId.localeCompare(b.ruleId);
}

function dedupe(findings: Finding[]): Finding[] {
  return [...new Map(findings.map((f) => [`${f.ruleId}|${f.file}|${f.line}`, f])).values()];
}

/** Runs every rule against the repo at `target`. Throws ScanError if the scan itself cannot run. */
export function scan(target: string): ScanResult {
  const root = resolve(target);
  if (!isDirectory(root)) throw new ScanError(`${target}: not a directory`);
  const config = loadConfig(root);
  const ctx = discover(root, config.exclude);
  const raw = RULES.flatMap((rule) =>
    rule.check(ctx).map((f): Finding => ({ ...f, ruleId: rule.id, severity: rule.severity })),
  );
  const findings = applySuppressions(dedupe(raw), ctx, config).sort(compareFindings);
  return {
    tool: { name: TOOL_NAME, version: VERSION },
    root,
    filesScanned: ctx.files.length,
    findings,
    score: score(findings),
  };
}
