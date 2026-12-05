# PG-PLG-001: Missing plugin metadata or security policy

**Severity:** Low (costs 1 points)

## Why it matters

Without a version, license, repository and author, users cannot tell who maintains the plugin, which release they run, or how to report a problem. Without SECURITY.md, a vulnerability report has nowhere private to go.

## What it looks like

```
{ "name": "my-plugin" }
```

## How to fix it

Fill in `version`, `license`, `repository` and `author` in plugin.json, and add a SECURITY.md that says how to report a vulnerability.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-PLG-001: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-PLG-001", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
