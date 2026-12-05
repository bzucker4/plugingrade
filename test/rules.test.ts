import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { RULES } from "../src/rules/index.js";
import { scan } from "../src/scan.js";
import { FIXTURES, fakeAwsKeyId, makeRepo } from "./helpers.js";

const GENERATED_BAD: Record<string, () => Record<string, string>> = {
  "PG-SEC-001": () => ({ "config.js": `export const awsKeyId = "${fakeAwsKeyId()}";\n` }),
};

function activeIds(root: string): string[] {
  return scan(root)
    .findings.filter((f) => !f.suppressed)
    .map((f) => f.ruleId);
}

function idsForBadFixture(ruleId: string): string[] {
  const generate = GENERATED_BAD[ruleId];
  if (!generate) return activeIds(join(FIXTURES, ruleId, "bad"));
  const repo = makeRepo(generate());
  try {
    return activeIds(repo.root);
  } finally {
    repo.cleanup();
  }
}

describe("every rule", () => {
  RULES.forEach((rule) => {
    describe(rule.id, () => {
      it("has a good fixture and a bad fixture", () => {
        assert.ok(existsSync(join(FIXTURES, rule.id, "good")), "missing good/ fixture");
        assert.ok(GENERATED_BAD[rule.id] || existsSync(join(FIXTURES, rule.id, "bad")), "missing bad/ fixture");
      });
      it("fires on the bad fixture", () => {
        assert.ok(idsForBadFixture(rule.id).includes(rule.id), `${rule.id} did not fire`);
      });
      it("stays quiet on the good fixture", () => {
        assert.ok(!activeIds(join(FIXTURES, rule.id, "good")).includes(rule.id), `${rule.id} fired on good/`);
      });
      it("documents risk, fix and example", () => {
        assert.ok(rule.title && rule.risk && rule.fix && rule.example);
      });
    });
  });

  it("have unique IDs", () => {
    assert.equal(new Set(RULES.map((r) => r.id)).size, RULES.length);
  });
});

const PERFECT = 100;

describe("clean-plugin fixture", () => {
  it("scores A with no findings", () => {
    const result = scan(join(FIXTURES, "clean-plugin"));
    assert.deepEqual(result.findings, []);
    assert.equal(result.score.grade, "A");
    assert.equal(result.score.points, PERFECT);
  });
});
