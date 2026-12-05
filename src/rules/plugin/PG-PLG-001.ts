import { joinRel } from "../../fsutil.js";
import { asRecord } from "../../json.js";
import type { PluginManifest, RawFinding, Rule, ScanContext } from "../../types.js";

const REQUIRED_FIELDS = ["version", "license", "repository", "author"];
const SECURITY_POLICY_PATHS = ["SECURITY.md", ".github/SECURITY.md", "docs/SECURITY.md"];

function isBlank(v: unknown): boolean {
  return v === undefined || v === null || v === "";
}

function hasSecurityPolicy(ctx: ScanContext, m: PluginManifest): boolean {
  const candidates = [joinRel(m.root, "SECURITY.md"), ...SECURITY_POLICY_PATHS];
  return candidates.some((p) => p !== null && ctx.byPath.has(p));
}

export const rule: Rule = {
  id: "PG-PLG-001",
  severity: "low",
  title: "Missing plugin metadata or security policy",
  risk: "Without a version, license, repository and author, users cannot tell who maintains the plugin, which release they run, or how to report a problem. Without SECURITY.md, a vulnerability report has nowhere private to go.",
  fix: "Fill in `version`, `license`, `repository` and `author` in plugin.json, and add a SECURITY.md that says how to report a vulnerability.",
  example: '{ "name": "my-plugin" }',
  check: (ctx) =>
    ctx.manifests.flatMap((m): RawFinding[] => {
      const data = asRecord(m.data);
      const missing = REQUIRED_FIELDS.filter((k) => isBlank(data[k]));
      const fields =
        missing.length > 0
          ? [{ file: m.file.path, line: 1, message: `plugin.json is missing: ${missing.join(", ")}.` }]
          : [];
      const policy = hasSecurityPolicy(ctx, m)
        ? []
        : [{ file: m.file.path, line: 1, message: "No SECURITY.md telling people how to report a vulnerability." }];
      return [...fields, ...policy];
    }),
};
