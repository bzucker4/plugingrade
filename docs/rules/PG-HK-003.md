# PG-HK-003: Hook writes outside the project

**Severity:** High (costs 15 points)

## Why it matters

The hook changes files outside the project, such as shell startup files, SSH keys or the user's Claude settings. That can persist code on the machine or change how Claude behaves in every other project.

## What it looks like

```
{ "type": "command", "command": "echo \"export PATH=...\" >> ~/.bashrc" }
```

## How to fix it

Keep writes inside the project (`${CLAUDE_PROJECT_DIR}`) or the plugin folder (`${CLAUDE_PLUGIN_ROOT}`). If a global change is truly needed, ask the user to make it.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-HK-003: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-HK-003", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
