# PG-MCP-003: Secret typed into MCP config

**Severity:** Medium (costs 5 points)

## Why it matters

A token or password is written directly into the MCP config. The config gets committed, shared and copied into bug reports, and the secret goes with it.

## What it looks like

```
{ "env": { "API_TOKEN": "<the real token pasted here>" } }
```

## How to fix it

Reference an environment variable instead, such as `"GITHUB_TOKEN": "${GITHUB_TOKEN}"`, and document which variables the user must set.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-MCP-003: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-MCP-003", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
