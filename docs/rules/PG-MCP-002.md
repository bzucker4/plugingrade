# PG-MCP-002: Remote MCP server over plain HTTP

**Severity:** High (costs 15 points)

## Why it matters

Traffic to the server, including tokens in headers and every tool result, travels unencrypted. Anyone on the network path can read or change it.

## What it looks like

```
{ "type": "http", "url": "http://mcp.example.com/mcp" }
```

## How to fix it

Use the server's `https://` URL. Plain `http://` is fine only for localhost.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-MCP-002: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-MCP-002", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
