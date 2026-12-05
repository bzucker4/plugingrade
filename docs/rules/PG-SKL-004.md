# PG-SKL-004: Web-facing subagent with every tool

**Severity:** Medium (costs 5 points)

## Why it matters

A subagent with no `tools` list gets every tool, including Bash and file edits. If it also reads web pages, text on a malicious page can steer it into running commands.

## What it looks like

```
---
name: researcher
description: Searches the web and summarizes pages
---
```

## How to fix it

Add a `tools:` line to the agent's frontmatter listing only what it needs, for example `tools: WebFetch, Read`.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-SKL-004: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-SKL-004", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
