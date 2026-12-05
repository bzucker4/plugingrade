import type { Rule } from "../../types.js";

// Local addresses, where plain http is fine, with a literal or variable port: matches "http://localhost:3000/mcp" and "http://127.0.0.1:${PORT:-27182}/mcp", rejects "http://mcp.example.com".
// Tester: https://regex101.com/?regex=%5Ehttp%3A%5C%2F%5C%2F(%3F%3Alocalhost%7C127%5C.%5Cd%2B%5C.%5Cd%2B%5C.%5Cd%2B%7C%5C%5B%3A%3A1%5C%5D%7C0%5C.0%5C.0%5C.0)(%3F%3A%3A%5B%5E%2F%5D*)%3F(%3F%3A%5C%2F%7C%24)&flags=i&testString=http%3A%2F%2Flocalhost%3A3000%2Fmcp%0Ahttp%3A%2F%2F127.0.0.1%3A%24%7BPORT%3A-27182%7D%2Fmcp&flavor=javascript
const LOCAL_HTTP_RE = /^http:\/\/(?:localhost|127\.\d+\.\d+\.\d+|\[::1\]|0\.0\.0\.0)(?::[^/]*)?(?:\/|$)/i;

export const rule: Rule = {
  id: "PG-MCP-002",
  severity: "high",
  title: "Remote MCP server over plain HTTP",
  risk: "Traffic to the server, including tokens in headers and every tool result, travels unencrypted. Anyone on the network path can read or change it.",
  fix: "Use the server's `https://` URL. Plain `http://` is fine only for localhost.",
  example: '{ "type": "http", "url": "http://mcp.example.com/mcp" }',
  check: (ctx) =>
    ctx.mcpServers
      .filter((s) => s.url?.toLowerCase().startsWith("http://") && !LOCAL_HTTP_RE.test(s.url))
      .map((s) => ({
        file: s.file,
        line: s.line,
        message: `MCP server "${s.name}" connects over plain HTTP (${s.url}).`,
      })),
};
