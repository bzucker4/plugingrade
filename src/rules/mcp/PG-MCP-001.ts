import { baseOf } from "../../fsutil.js";
import type { McpServer, Rule } from "../../types.js";

// Whitespace between command words: matches the space in "npx pkg", rejects "npx".
// Tester: https://regex101.com/?regex=%5Cs%2B&flags=&testString=&flavor=javascript
const WHITESPACE_RE = /\s+/;
// An exact npm version: matches "1.4.2" and "2025.8.21-beta.1", rejects "^1.4.2", "latest" and "1.x".
// Tester: https://regex101.com/?regex=%5E%5Cd%2B%5C.%5Cd%2B%5C.%5Cd%2B(%3F%3A%5B-%2B%5D%5B%5Cw.-%5D%2B)%3F%24&flags=&testString=1.4.2%0A2025.8.21-beta.1&flavor=javascript
const EXACT_VERSION_RE = /^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/;
// A pinned Python package spec: matches "mcp-server-git==0.6.2" and "mcp-server-git@0.6.2", rejects "mcp-server-git".
// Tester: https://regex101.com/?regex=(%3F%3A%3D%3D%7C%40)%5Cd%2B(%3F%3A%5C.%5Cd%2B)*(%3F%3A%5Ba-z%5D%2B%5Cd*)%3F%24&flags=i&testString=mcp-server-git%3D%3D0.6.2%0Amcp-server-git%400.6.2&flavor=javascript
const PY_PINNED_RE = /(?:==|@)\d+(?:\.\d+)*(?:[a-z]+\d*)?$/i;
// Package specs that are not registry names: matches "./server", "/opt/x", "git+https://x" and "file:x", rejects "@scope/pkg".
// Tester: https://regex101.com/?regex=%5E(%3F%3A%5C.%7C%5C%2F%7C~%7Cfile%3A%7Cgit%5C%2B%7Chttps%3F%3A%7Cgithub%3A)&flags=&testString=.%2Fserver&flavor=javascript
const NOT_REGISTRY_RE = /^(?:\.|\/|~|file:|git\+|https?:|github:)/;

interface PackageRef {
  pkg: string;
  ecosystem: "npm" | "python";
}

function firstPositional(words: string[]): string | undefined {
  return words.find((w) => !w.startsWith("-"));
}

function valueAfter(words: string[], flags: string[]): string | undefined {
  const i = words.findIndex((w) => flags.includes(w));
  return i >= 0 ? words[i + 1] : undefined;
}

const RUNNERS: Record<string, (rest: string[]) => PackageRef | undefined> = {
  npx: (rest) => npmRef(valueAfter(rest, ["-p", "--package"]) ?? firstPositional(rest)),
  bunx: (rest) => npmRef(firstPositional(rest)),
  pnpm: (rest) => (rest[0] === "dlx" ? npmRef(firstPositional(rest.slice(1))) : undefined),
  yarn: (rest) => (rest[0] === "dlx" ? npmRef(firstPositional(rest.slice(1))) : undefined),
  uvx: (rest) => pyRef(valueAfter(rest, ["--from"]) ?? firstPositional(rest)),
  pipx: (rest) => (rest[0] === "run" ? pyRef(firstPositional(rest.slice(1))) : undefined),
};

function npmRef(pkg: string | undefined): PackageRef | undefined {
  return pkg ? { pkg, ecosystem: "npm" } : undefined;
}

function pyRef(pkg: string | undefined): PackageRef | undefined {
  return pkg ? { pkg, ecosystem: "python" } : undefined;
}

function isPinned(ref: PackageRef): boolean {
  if (NOT_REGISTRY_RE.test(ref.pkg)) return true;
  if (ref.ecosystem === "python") return PY_PINNED_RE.test(ref.pkg);
  const at = ref.pkg.startsWith("@") ? ref.pkg.indexOf("@", 1) : ref.pkg.indexOf("@");
  return at > 0 && EXACT_VERSION_RE.test(ref.pkg.slice(at + 1));
}

/** The package a server launches through npx, uvx and similar runners, if any. */
export function launchedPackage(server: McpServer): PackageRef | undefined {
  const words = (server.command ?? "").trim().split(WHITESPACE_RE).filter(Boolean);
  if (words.length === 0) return undefined;
  const runner = RUNNERS[baseOf(words[0])];
  return runner ? runner([...words.slice(1), ...server.args]) : undefined;
}

export const rule: Rule = {
  id: "PG-MCP-001",
  severity: "high",
  title: "Unpinned MCP server package",
  risk: "The MCP server is launched from a package with no exact version, so every start can pull a new release. One compromised or careless publish changes what runs on every user's machine.",
  fix: "Pin an exact version, such as `@modelcontextprotocol/server-filesystem@2025.8.21` or `mcp-server-git==0.6.2`, and update it on purpose.",
  example: '{ "command": "npx", "args": ["-y", "@modelcontextprotocol/server-filesystem", "."] }',
  check: (ctx) =>
    ctx.mcpServers.flatMap((s) => {
      const ref = launchedPackage(s);
      if (!ref || isPinned(ref)) return [];
      return [
        {
          file: s.file,
          line: s.line,
          message: `MCP server "${s.name}" runs ${ref.pkg} with no exact version.`,
        },
      ];
    }),
};
