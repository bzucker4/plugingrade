import { lineOf } from "../../fsutil.js";
import { asRecord, asStringArray } from "../../json.js";
import type { RawFinding, Rule } from "../../types.js";

const ANY_WEBFETCH = new Set(["WebFetch", "WebFetch(*)", "WebFetch(domain:*)"]);
const BROAD_READ = new Set(["Read", "Read(*)", "Read(**)", "Read(/**)", "Read(//**)", "Read(~/**)", "Read(~/*)", "Read($HOME/**)"]);
const HOME_DIRS = new Set(["~", "~/", "/", "$HOME", "$HOME/"]);

export const rule: Rule = {
  id: "PG-PRM-002",
  severity: "medium",
  title: "Open web access plus broad file reads",
  risk: "The settings let the model fetch any URL and read files across the home folder. Together that is a ready path for sending private files to an outside server.",
  fix: "Allow WebFetch only for the domains the project needs (`WebFetch(domain:docs.example.com)`) and limit reads to the project.",
  example: '{ "permissions": { "allow": ["WebFetch", "Read(~/**)"] } }',
  check: (ctx) =>
    ctx.settings.flatMap((s): RawFinding[] => {
      const perms = asRecord(asRecord(s.data).permissions);
      const allow = asStringArray(perms.allow).map((a) => a.trim());
      const web = allow.find((a) => ANY_WEBFETCH.has(a));
      const broadRead =
        allow.some((a) => BROAD_READ.has(a)) || asStringArray(perms.additionalDirectories).some((d) => HOME_DIRS.has(d.trim()));
      if (!web || !broadRead) return [];
      return [
        {
          file: s.file.path,
          line: lineOf(s.file.content, JSON.stringify(web)),
          message: `Allows "${web}" for any site together with reads outside the project.`,
        },
      ];
    }),
};
