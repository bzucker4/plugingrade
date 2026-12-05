import { PLUGIN_ROOT_PREFIX_RE, scriptRefs } from "../../discover.js";
import type { Rule } from "../../types.js";

export const rule: Rule = {
  id: "PG-HK-004",
  severity: "medium",
  title: "Hook script outside the plugin folder",
  risk: "A plugin hook calls a script by a relative or absolute path. Claude runs hooks from the user's project folder, so the path can point at a file the plugin does not control, including one planted in the project.",
  fix: "Reference scripts as `${CLAUDE_PLUGIN_ROOT}/scripts/name.sh` so they always resolve inside the installed plugin.",
  example: '{ "type": "command", "command": "bash ./scripts/format.sh" }',
  check: (ctx) =>
    ctx.hooks
      .filter((h) => h.source === "plugin")
      .flatMap((h) =>
        scriptRefs(h.command)
          .filter((ref) => !PLUGIN_ROOT_PREFIX_RE.test(ref))
          .map((ref) => ({
            file: h.file,
            line: h.line,
            message: `${h.event} hook runs "${ref}", which is not under \${CLAUDE_PLUGIN_ROOT}.`,
          })),
      ),
};
