import { lineOf } from "../../fsutil.js";
import { asRecord, asString, asStringArray } from "../../json.js";
import type { RawFinding, Rule } from "../../types.js";

const BROAD_BASH = new Set(["Bash", "Bash(*)", "Bash(**)", "Bash(*:*)", "Bash(:*)", "*"]);

export const rule: Rule = {
  id: "PG-PRM-001",
  severity: "high",
  title: "Unrestricted shell or bypassed permissions",
  risk: "The settings allow every shell command without a prompt, or turn permission prompts off entirely. Any instruction the model picks up, including injected ones, can then run anything.",
  fix: "List the exact commands the project needs, such as `Bash(npm test:*)`, and keep the default permission mode.",
  example: '{ "permissions": { "allow": ["Bash(*)"], "defaultMode": "bypassPermissions" } }',
  check: (ctx) =>
    ctx.settings.flatMap((s): RawFinding[] => {
      const perms = asRecord(asRecord(s.data).permissions);
      const broad = asStringArray(perms.allow)
        .filter((a) => BROAD_BASH.has(a.trim()))
        .map((a) => ({
          file: s.file.path,
          line: lineOf(s.file.content, JSON.stringify(a)),
          message: `Allows every shell command without asking ("${a}").`,
        }));
      const bypass =
        asString(perms.defaultMode) === "bypassPermissions"
          ? [
              {
                file: s.file.path,
                line: lineOf(s.file.content, '"bypassPermissions"'),
                message: "Sets defaultMode to bypassPermissions, which skips every permission prompt.",
              },
            ]
          : [];
      return [...broad, ...bypass];
    }),
};
