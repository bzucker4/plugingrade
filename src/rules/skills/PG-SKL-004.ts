import type { AgentFile, Rule } from "../../types.js";

// Signs that an agent works with web content: matches "fetch the URL" and "search the web", rejects "read the file".
// Tester: https://regex101.com/?regex=%5Cb(%3F%3Aweb%7Cwebsites%3F%7Curls%3F%7Cbrowse%7Cbrowsing%7Cfetch%7Chttps%3F%7Cinternet%7Conline)%5Cb&flags=i&testString=fetch%20the%20URL%0Asearch%20the%20web&flavor=javascript
const WEB_RE = /\b(?:web|websites?|urls?|browse|browsing|fetch|https?|internet|online)\b/i;

function hasEveryTool(a: AgentFile): boolean {
  return a.tools === null || a.tools.includes("*");
}

export const rule: Rule = {
  id: "PG-SKL-004",
  severity: "medium",
  title: "Web-facing subagent with every tool",
  risk: "A subagent with no `tools` list gets every tool, including Bash and file edits. If it also reads web pages, text on a malicious page can steer it into running commands.",
  fix: "Add a `tools:` line to the agent's frontmatter listing only what it needs, for example `tools: WebFetch, Read`.",
  example: "---\nname: researcher\ndescription: Searches the web and summarizes pages\n---",
  check: (ctx) =>
    ctx.agents
      .filter((a) => hasEveryTool(a) && WEB_RE.test(a.body))
      .map((a) => ({
        file: a.file.path,
        line: 1,
        message: "Subagent works with web content and has every tool, because its frontmatter has no tools list.",
      })),
};
