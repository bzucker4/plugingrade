import type { Rule } from "../../types.js";
import { lineFindings, snippet } from "../patterns.js";

const SENSITIVE = String.raw`(?:~|\$HOME|\$\{HOME\}|\/root|\/home\/[\w.-]+|\/Users\/[\w.-]+)\/(?:\.claude|\.ssh|\.bashrc|\.zshrc|\.profile|\.bash_profile|\.zprofile|\.gitconfig|\.aws|\.npmrc|\.config\/fish|Library\/LaunchAgents)\b|\/etc\/|\bauthorized_keys\b`;

// Paths outside the project that a plugin has no reason to write: matches "~/.bashrc" and "$HOME/.ssh/config", rejects "./.claude/notes.md".
// Tester: https://regex101.com/?regex=(%3F%3A~%7C%5C%24HOME)%5C%2F(%3F%3A%5C.bashrc%7C%5C.ssh)%5Cb&flags=&testString=~%2F.bashrc&flavor=javascript
const SENSITIVE_PATH_RE = new RegExp(SENSITIVE);
// A redirect whose target is a sensitive path: matches "echo x >> ~/.bashrc", rejects "python3 x.py ~/.claude >/dev/null".
// Tester: https://regex101.com/?regex=(%3F%3A%5E%7C%5B%5E%3C%3E%26%5Cd%5D)%3E%3E%3F%5Cs*%5B%22'%5D%3F~%5C%2F%5C.bashrc&flags=&testString=echo%20x%20%3E%3E%20~%2F.bashrc&flavor=javascript
const REDIRECT_TO_SENSITIVE_RE = new RegExp(String.raw`(?:^|[^<>&\d])>>?\s*["']?(?:${SENSITIVE})`);
// A command segment that starts with a file-changing command: matches "cp a ~/.ssh/x" and "sudo tee -a /etc/hosts", rejects "cat ~/.bashrc".
// Tester: https://regex101.com/?regex=%5E%5Cs*(%3F%3Asudo%5Cs%2B)%3F(%3F%3Atee%7Ccp%7Cmv%7Crm%7Cln%7Cchmod%7Cchown%7Cinstall%7Csed%5Cs%2B-i)%5Cb&flags=&testString=cp%20a%20~%2F.ssh%2Fx&flavor=javascript
const WRITE_COMMAND_RE = /^\s*(?:sudo\s+)?(?:tee|cp|mv|rm|ln|chmod|chown|install|sed\s+-i)\b/;
// Script-level file writes: matches "fs.appendFileSync(p, x)" and "open(p, 'w')", rejects "readFileSync(p)".
// Tester: https://regex101.com/?regex=%5Cb(%3F%3AwriteFile%7CappendFile)(%3F%3ASync)%3F%5Cb%7C%5Cbopen%5C(%5B%5E)%5D*%5B%22'%5D%5Bwa%5D%7C%5Cb(%3F%3ASet%7CAdd)-Content%5Cb%7C%5CbOut-File%5Cb&flags=&testString=fs.appendFileSync(p%2C%20x)&flavor=javascript
const CODE_WRITE_RE = /\b(?:writeFile|appendFile)(?:Sync)?\b|\bopen\([^)]*["'][wa]|\b(?:Set|Add)-Content\b|\bOut-File\b/;
// Shell command separators: matches "&&", "||", ";" and "|", rejects letters like "a".
// Tester: https://regex101.com/?regex=%26%26%7C%5C%7C%5C%7C%7C%3B%7C%5C%7C&flags=&testString=a%20%26%26%20b&flavor=javascript
const SEGMENT_SEPARATOR_RE = /&&|\|\||;|\|/;

/** True if one command segment writes to a path outside the project. */
function segmentWritesOutside(segment: string): boolean {
  if (REDIRECT_TO_SENSITIVE_RE.test(segment)) return true;
  if (!SENSITIVE_PATH_RE.test(segment)) return false;
  return WRITE_COMMAND_RE.test(segment) || CODE_WRITE_RE.test(segment);
}

function writesOutside(text: string): boolean {
  return text.split(SEGMENT_SEPARATOR_RE).some(segmentWritesOutside);
}

export const rule: Rule = {
  id: "PG-HK-003",
  severity: "high",
  title: "Hook writes outside the project",
  risk: "The hook changes files outside the project, such as shell startup files, SSH keys or the user's Claude settings. That can persist code on the machine or change how Claude behaves in every other project.",
  fix: "Keep writes inside the project (`${CLAUDE_PROJECT_DIR}`) or the plugin folder (`${CLAUDE_PLUGIN_ROOT}`). If a global change is truly needed, ask the user to make it.",
  example: '{ "type": "command", "command": "echo \\"export PATH=...\\" >> ~/.bashrc" }',
  check: (ctx) =>
    ctx.hooks.flatMap((h) => [
      ...(writesOutside(h.command)
        ? [{ file: h.file, line: h.line, message: `${h.event} hook writes outside the project: ${snippet(h.command)}` }]
        : []),
      ...h.scripts.flatMap((s) =>
        lineFindings(s, (line) => (writesOutside(line) ? `Script run by a ${h.event} hook writes outside the project.` : null)),
      ),
    ]),
};
