import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderRuleDoc, renderRuleIndex } from "../src/docs.js";
import { RULES } from "../src/rules/index.js";

const outDir = fileURLToPath(new URL("../../docs/rules/", import.meta.url));
mkdirSync(outDir, { recursive: true });
RULES.forEach((r) => writeFileSync(`${outDir}${r.id}.md`, renderRuleDoc(r)));
writeFileSync(`${outDir}README.md`, renderRuleIndex(RULES));
process.stdout.write(`Wrote ${RULES.length} rule pages to docs/rules/\n`);
