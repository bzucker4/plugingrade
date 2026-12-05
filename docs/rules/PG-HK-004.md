# PG-HK-004: Hook script outside the plugin folder

**Severity:** Medium (costs 5 points)

## Why it matters

A plugin hook calls a script by a relative or absolute path. Claude runs hooks from the user's project folder, so the path can point at a file the plugin does not control, including one planted in the project.

## What it looks like

```
{ "type": "command", "command": "bash ./scripts/format.sh" }
```

## How to fix it

Reference scripts as `${CLAUDE_PLUGIN_ROOT}/scripts/name.sh` so they always resolve inside the installed plugin.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-HK-004: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-HK-004", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
