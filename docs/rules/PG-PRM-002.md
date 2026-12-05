# PG-PRM-002: Open web access plus broad file reads

**Severity:** Medium (costs 5 points)

## Why it matters

The settings let the model fetch any URL and read files across the home folder. Together that is a ready path for sending private files to an outside server.

## What it looks like

```
{ "permissions": { "allow": ["WebFetch", "Read(~/**)"] } }
```

## How to fix it

Allow WebFetch only for the domains the project needs (`WebFetch(domain:docs.example.com)`) and limit reads to the project.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-PRM-002: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-PRM-002", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
