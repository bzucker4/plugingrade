import type { Config } from "./config.js";
import { matchesAny } from "./fsutil.js";
import type { Finding, ScanContext } from "./types.js";

// An inline suppression: matches "plugingrade-ignore PG-HK-002: logs locally only" (captures the rule and reason), rejects "plugingrade PG-HK-002".
// Tester: https://regex101.com/?regex=plugingrade-ignore%5Cs%2B(PG-%5BA-Z%5D%2B-%5Cd%7B3%7D)(%3F%3A%5Cs*%3A%5Cs*(.*%3F))%3F%5Cs*(%3F%3A--%3E%7C%5C*%5C%2F)%3F%5Cs*%24&flags=&testString=plugingrade-ignore%20PG-HK-002%3A%20logs%20locally%20only&flavor=javascript
const INLINE_RE = /plugingrade-ignore\s+(PG-[A-Z]+-\d{3})(?:\s*:\s*(.*?))?\s*(?:-->|\*\/)?\s*$/;
const NO_REASON = "(no reason given)";

function inlineReason(ctx: ScanContext, f: Finding): string | undefined {
  const lines = ctx.byPath.get(f.file)?.lines ?? [];
  const sameLine = f.line - 1;
  const lineAbove = sameLine - 1;
  const nearby = [lines[sameLine], lines[lineAbove]].filter((l): l is string => typeof l === "string");
  return nearby
    .map((l) => INLINE_RE.exec(l))
    .filter((m): m is RegExpExecArray => m !== null && m[1] === f.ruleId)
    .map((m) => m[2] || NO_REASON)[0];
}

function configReason(config: Config, f: Finding): string | undefined {
  return config.ignore.find((e) => e.rule === f.ruleId && (!e.path || matchesAny(f.file, [e.path])))?.reason;
}

/** Marks findings silenced by an inline comment (on the line or the line above) or by .plugingrade.json. */
export function applySuppressions(findings: Finding[], ctx: ScanContext, config: Config): Finding[] {
  return findings.map((f) => {
    const inline = inlineReason(ctx, f);
    if (inline) return { ...f, suppressed: { reason: inline, source: "inline" } };
    const fromConfig = configReason(config, f);
    return fromConfig ? { ...f, suppressed: { reason: fromConfig, source: "config" } } : f;
  });
}
