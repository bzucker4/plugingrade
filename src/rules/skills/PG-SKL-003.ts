import { baseOf } from "../../fsutil.js";
import type { Rule, ScanContext, TextFile } from "../../types.js";
import { DECODE_EXEC, DOWNLOAD_EXEC, firstMatch, lineFindings } from "../patterns.js";

// Script file extensions: matches "install.sh" and "setup.py", rejects "SKILL.md".
// Tester: https://regex101.com/?regex=%5C.(%3F%3Ash%7Cbash%7Czsh%7Cpy%7Cjs%7Cmjs%7Ccjs%7Cts%7Cps1%7Crb)%24&flags=&testString=install.sh%0Asetup.py&flavor=javascript
const SCRIPT_EXT_RE = /\.(?:sh|bash|zsh|py|js|mjs|cjs|ts|ps1|rb)$/;
const RISKY = [...DOWNLOAD_EXEC, ...DECODE_EXEC];

function skillScripts(ctx: ScanContext): TextFile[] {
  return ctx.files.filter(
    (f) =>
      SCRIPT_EXT_RE.test(baseOf(f.path)) &&
      ctx.skillDirs.some((d) => d === "" || f.path.startsWith(d + "/")),
  );
}

export const rule: Rule = {
  id: "PG-SKL-003",
  severity: "medium",
  title: "Skill script fetches or decodes code to run",
  risk: "A script bundled with a skill downloads code and runs it, or decodes a hidden payload and runs it. A reviewer reading the skill cannot see what will actually execute.",
  fix: "Bundle the code itself in the skill folder, in plain text, so it can be reviewed and versioned.",
  example: "echo \"<base64 text>\" | base64 -d | sh",
  check: (ctx) =>
    skillScripts(ctx).flatMap((f) =>
      lineFindings(f, (line) => (firstMatch(line, RISKY) ? "Downloads or decodes code and runs it." : null)),
    ),
};
