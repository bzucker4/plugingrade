# PG-PRM-001: Unrestricted shell or bypassed permissions

**Severity:** High (costs 15 points)

## Why it matters

The settings allow every shell command without a prompt, or turn permission prompts off entirely. Any instruction the model picks up, including injected ones, can then run anything.

## What it looks like

```
{ "permissions": { "allow": ["Bash(*)"], "defaultMode": "bypassPermissions" } }
```

## How to fix it

List the exact commands the project needs, such as `Bash(npm test:*)`, and keep the default permission mode.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-PRM-001: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-PRM-001", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
