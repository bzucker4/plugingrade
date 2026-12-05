import type { Rule } from "../../types.js";
import { lineFindings, mask, SECRET_PATTERNS } from "../patterns.js";

export const rule: Rule = {
  id: "PG-SEC-001",
  severity: "critical",
  title: "Committed secret",
  risk: "An API key, token or private key is written into a file in the repo. Anyone who can read the repo, or any copy of it, can use that credential.",
  fix: "Revoke the credential first, then load it from an environment variable or a secrets manager, and remove it from git history (for example with git filter-repo).",
  example: 'const client = new Client({ apiKey: "<a real key pasted here>" });',
  check: (ctx) =>
    ctx.files.flatMap((file) =>
      lineFindings(file, (line) => {
        const hit = SECRET_PATTERNS.map((p) => ({ name: p.name, m: p.re.exec(line) })).find((x) => x.m);
        return hit?.m ? `${hit.name} found (${mask(hit.m[0])}).` : null;
      }),
    ),
};
