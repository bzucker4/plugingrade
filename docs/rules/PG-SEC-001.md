# PG-SEC-001: Committed secret

**Severity:** Critical (costs 40 points and means an F)

## Why it matters

An API key, token or private key is written into a file in the repo. Anyone who can read the repo, or any copy of it, can use that credential.

## What it looks like

```
const client = new Client({ apiKey: "<a real key pasted here>" });
```

## How to fix it

Revoke the credential first, then load it from an environment variable or a secrets manager, and remove it from git history (for example with git filter-repo).

## Silencing it

If the finding is a false positive, or you accept the risk, say why so the reason shows in the report:

- In Markdown or scripts, put `plugingrade-ignore PG-SEC-001: <reason>` in a comment on the line or the line above.
- For JSON files, add `{ "rule": "PG-SEC-001", "path": "<file or glob>", "reason": "<reason>" }` to the `ignore` list in `.plugingrade.json`.

Silenced findings cost no points, but the report and badge count them.
