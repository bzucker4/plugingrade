# PG-SKL-003: Skill script fetches or decodes code to run

**Severity:** Medium (costs 5 points)

## Why it matters

A script bundled with a skill downloads code and runs it, or decodes a hidden payload and runs it. A reviewer reading the skill cannot see what will actually execute.

## What it looks like

```
echo "<base64 text>" | base64 -d | sh
```

## How to fix it

Bundle the code itself in the skill folder, in plain text, so it can be reviewed and versioned.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-SKL-003: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-SKL-003", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
