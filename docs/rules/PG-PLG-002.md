# PG-PLG-002: Marketplace source not pinned

**Severity:** Low (costs 1 points)

## Why it matters

The marketplace points at a branch rather than a release tag or commit. Anyone who can push to that branch changes what users install, with no new release to review.

## What it looks like

```
{ "name": "demo", "source": { "source": "github", "repo": "example/demo", "ref": "main" } }
```

## How to fix it

Set `ref` to a release tag such as `v1.2.0`, or `sha` to a full commit SHA, and bump it when you publish.

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-PLG-002: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-PLG-002", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
