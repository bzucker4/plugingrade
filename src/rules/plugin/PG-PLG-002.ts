import { lineOf } from "../../fsutil.js";
import { asArray, asRecord, asString } from "../../json.js";
import type { JsonFile, RawFinding, Rule } from "../../types.js";

// A tag-like ref or a full commit SHA: matches "v1.2.0", "1.2.0" and a 40-character hex SHA, rejects "main".
// Tester: https://regex101.com/?regex=%5E(%3F%3Av%3F%5Cd%2B(%3F%3A%5C.%5Cd%2B)*(%3F%3A%5B-%2B.%5D%5B%5Cw.%5D%2B)%3F%7C%5B0-9a-f%5D%7B40%7D)%24&flags=i&testString=v1.2.0&flavor=javascript
const PINNED_REF_RE = /^(?:v?\d+(?:\.\d+)*(?:[-+.][\w.]+)?|[0-9a-f]{40})$/i;
// A full commit SHA: matches 40 hex characters such as "3f2a9c1e5b7d4e8a9c217d4e5f6a8b903f2a9c1e", rejects "3f2a9c1".
// Tester: https://regex101.com/?regex=%5E%5B0-9a-f%5D%7B40%7D%24&flags=i&testString=&flavor=javascript
const FULL_SHA_RE = /^[0-9a-f]{40}$/i;
const REMOTE_SOURCES = new Set(["github", "git", "url"]);

function unpinnedPlugins(m: JsonFile): RawFinding[] {
  return asArray(asRecord(m.data).plugins).flatMap((p): RawFinding[] => {
    const plugin = asRecord(p);
    const source = asRecord(plugin.source);
    const kind = asString(source.source);
    if (!kind || !REMOTE_SOURCES.has(kind)) return [];
    const sha = asString(source.sha);
    const ref = asString(source.ref);
    if ((sha && FULL_SHA_RE.test(sha)) || (ref && PINNED_REF_RE.test(ref))) return [];
    const name = asString(plugin.name) ?? "(unnamed)";
    const where = ref ? `branch "${ref}"` : "the default branch";
    return [
      {
        file: m.file.path,
        line: lineOf(m.file.content, JSON.stringify(name)),
        message: `Plugin "${name}" follows ${where}, so every push changes what users install.`,
      },
    ];
  });
}

export const rule: Rule = {
  id: "PG-PLG-002",
  severity: "low",
  title: "Marketplace source not pinned",
  risk: "The marketplace points at a branch rather than a release tag or commit. Anyone who can push to that branch changes what users install, with no new release to review.",
  fix: "Set `ref` to a release tag such as `v1.2.0`, or `sha` to a full commit SHA, and bump it when you publish.",
  example: '{ "name": "demo", "source": { "source": "github", "repo": "example/demo", "ref": "main" } }',
  check: (ctx) => ctx.marketplaces.flatMap(unpinnedPlugins),
};
