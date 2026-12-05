# PG-SEC-002: Env file can be committed

**Severity:** Medium (costs 5 points)

## Why it matters

A .env file usually holds API keys. If .gitignore does not exclude it, one `git add .` publishes every key in it. The rule fires when a .env file is present, or when the code loads one (dotenv or a .env.example) and .gitignore has no .env line.

## What it looks like

```
# .gitignore
node_modules/
dist/
# no .env line
```

## How to fix it

Add `.env` (or `.env*`) to .gitignore, and commit a `.env.example` with placeholder values instead.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-SEC-002: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-SEC-002", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
