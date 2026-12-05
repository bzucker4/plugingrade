import type { Finding, ScanResult, Severity } from "../types.js";
import { SEVERITIES } from "../types.js";
import { ruleDocUrl } from "../version.js";

const LABEL_WIDTH = 10;
const ANSI: Record<Severity | "dim" | "bold" | "reset", string> = {
  critical: "\u001b[1;31m",
  high: "\u001b[31m",
  medium: "\u001b[33m",
  low: "\u001b[36m",
  dim: "\u001b[2m",
  bold: "\u001b[1m",
  reset: "\u001b[0m",
};

type Paint = (style: keyof typeof ANSI, text: string) => string;

function painter(color: boolean): Paint {
  return (style, text) => (color ? `${ANSI[style]}${text}${ANSI.reset}` : text);
}

function findingLines(f: Finding, paint: Paint): string[] {
  const label = paint(f.severity, f.severity.toUpperCase().padEnd(LABEL_WIDTH));
  return [
    `  ${label}${f.ruleId}  ${f.file}:${f.line}`,
    `  ${" ".repeat(LABEL_WIDTH)}${f.message}`,
    `  ${" ".repeat(LABEL_WIDTH)}${paint("dim", ruleDocUrl(f.ruleId))}`,
  ];
}

function summary(result: ScanResult): string {
  const parts = SEVERITIES.filter((s) => result.score.counts[s] > 0).map((s) => `${result.score.counts[s]} ${s}`);
  const counts = parts.length > 0 ? parts.join(", ") : "no findings";
  const silenced = result.score.suppressed > 0 ? `, ${result.score.suppressed} silenced` : "";
  return `${counts}${silenced}`;
}

export function renderText(result: ScanResult, color: boolean): string {
  const paint = painter(color);
  const active = result.findings.filter((f) => !f.suppressed);
  const silenced = result.findings.filter((f) => f.suppressed);
  const header = `PluginGrade ${result.tool.version}  scanned ${result.filesScanned} files in ${result.root}`;
  const body = active.flatMap((f) => ["", ...findingLines(f, paint)]);
  const silencedBody =
    silenced.length > 0
      ? ["", paint("dim", "Silenced:"), ...silenced.map((f) => paint("dim", `  ${f.ruleId}  ${f.file}:${f.line}  (${f.suppressed?.reason})`))]
      : [];
  const grade = paint("bold", `Grade: ${result.score.grade} (${result.score.points}/100)`);
  return [header, ...body, ...silencedBody, "", `${grade}  ${summary(result)}`, ""].join("\n");
}
