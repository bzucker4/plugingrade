# Contributing

Thanks for helping. The most useful contribution is a new rule, or a fix for a false positive.

## Setup

```bash
npm install
npm test        # builds, then runs every test
npm run scan    # scans this repo with the current build
```

Node 20 or newer. PluginGrade has no runtime dependencies, and new code should keep it that way.

## Adding a rule

A rule is one file, two fixtures and one generated doc page:

1. **The rule:** `src/rules/<group>/PG-<GROUP>-<NNN>.ts`, exporting `rule: Rule` with `id`, `severity`,
   `title`, `risk`, `fix`, `example` and `check`. Copy a rule in the same group to start.
2. **Register it** in `src/rules/index.ts`.
3. **Fixtures:** `test/fixtures/<RULE-ID>/bad/` must make the rule fire, and `test/fixtures/<RULE-ID>/good/`
   must not. The test suite checks both for every rule automatically.
4. **Docs:** run `npm run docs` to regenerate `docs/rules/`. A test fails if the docs are stale.
5. **The clean fixture** in `test/fixtures/clean-plugin/` must still score A with zero findings.

Rules must be deterministic: same files in, same findings out. No network calls and no LLM calls.

## Severity

| Severity | Use it for | Points lost |
| --- | --- | --- |
| Critical | Code execution or credential exposure with no user action | 40, and the grade is F |
| High | A realistic path to running code, leaking data or bypassing the user | 15 |
| Medium | Risky defaults that need a second mistake to cause harm | 5 |
| Low | Hygiene: metadata, pinning, policy files | 1 |

## Secrets in tests

Never commit anything shaped like a real credential, even a fake one: GitHub push protection and other
scanners will flag it. Build such values at runtime instead (see `fakeAwsKeyId` in `test/helpers.ts`).

## Code style

TypeScript, strict mode. Prefer `.map`/`.filter`/`.flatMap` over loops, avoid `any`, name numeric
constants, and put a comment above every regex saying what it matches and what it rejects.
