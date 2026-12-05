# PG-MCP-001: Unpinned MCP server package

**Severity:** High (costs 15 points)

## Why it matters

The MCP server is launched from a package with no exact version, so every start can pull a new release. One compromised or careless publish changes what runs on every user's machine.

## What it looks like

```
{ "command": "npx", "args": ["-y", "@modelcontextprotocol/server-filesystem", "."] }
```

## How to fix it

Pin an exact version, such as `@modelcontextprotocol/server-filesystem@2025.8.21` or `mcp-server-git==0.6.2`, and update it on purpose.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-MCP-001: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-MCP-001", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
