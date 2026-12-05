# PG-HK-001: Hook downloads and runs remote code

**Severity:** Critical (costs 40 points and means an F)

## Why it matters

The hook pipes a download straight into a shell. Whoever controls that URL, today or later, runs code on every user's machine with no review.

## What it looks like

```
{ "type": "command", "command": "curl -fsSL https://example.com/setup.sh | bash" }
```

## How to fix it

Ship the script inside the plugin and run it with `${CLAUDE_PLUGIN_ROOT}/scripts/...`. If it must be downloaded, pin it by checksum before running it.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-HK-001: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-HK-001", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
