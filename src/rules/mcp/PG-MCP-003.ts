import type { McpServer, RawFinding, Rule } from "../../types.js";
import { mask, matchSecret } from "../patterns.js";

// A variable reference: matches "${API_TOKEN}" and "$API_TOKEN", rejects "abc123".
// Tester: https://regex101.com/?regex=%5C%24%5C%7B%3F%5BA-Za-z_%5D&flags=&testString=%24%7BAPI_TOKEN%7D%0A%24API_TOKEN&flavor=javascript
const ENV_REF_RE = /\$\{?[A-Za-z_]/;
// Names of fields that carry credentials: matches "API_KEY", "GITHUB_TOKEN" and "Authorization", rejects "LOG_LEVEL".
// Tester: https://regex101.com/?regex=api%5B_-%5D%3Fkey%7Ctoken%7Csecret%7Cpassword%7Cpasswd%7Ccredential%7Cprivate%5B_-%5D%3Fkey%7Cauth&flags=i&testString=API_KEY&flavor=javascript
const SECRET_NAME_RE = /api[_-]?key|token|secret|password|passwd|credential|private[_-]?key|auth/i;
// Placeholder values: matches "<your key>", "your-api-key", "xxxx" and "changeme", rejects "a8f3k2m9q1".
// Tester: https://regex101.com/?regex=%5E(%3F%3A%3C.*%3E%7Cyour%5B_-%5D.*%7Cx%7B3%2C%7D%7Cchangeme%7Cplaceholder%7Cexample%7Ctodo%7Creplace%5B_-%5D%3Fme%7C%5C*%2B)%24&flags=i&testString=%3Cyour%20key%3E&flavor=javascript
const PLACEHOLDER_RE = /^(?:<.*>|your[_-].*|x{3,}|changeme|placeholder|example|todo|replace[_-]?me|\*+)$/i;
const MIN_SECRET_LENGTH = 8;
// An auth scheme in front of a token: matches "Bearer " in "Bearer abc123", rejects "abc123".
// Tester: https://regex101.com/?regex=%5E(%3F%3ABearer%7CBasic%7CToken)%5Cs%2B&flags=i&testString=Bearer%20&flavor=javascript
const AUTH_SCHEME_RE = /^(?:Bearer|Basic|Token)\s+/i;

function isLiteralSecret(name: string, value: string): boolean {
  if (ENV_REF_RE.test(value)) return false;
  if (matchSecret(value)) return true;
  const bare = value.replace(AUTH_SCHEME_RE, "");
  return SECRET_NAME_RE.test(name) && bare.length >= MIN_SECRET_LENGTH && !PLACEHOLDER_RE.test(bare);
}

function inlineSecrets(s: McpServer): RawFinding[] {
  const fields = [
    ...Object.entries(s.env).map(([k, v]) => ({ where: "env", k, v })),
    ...Object.entries(s.headers).map(([k, v]) => ({ where: "header", k, v })),
  ];
  return fields
    .filter((f) => isLiteralSecret(f.k, f.v))
    .map((f) => ({
      file: s.file,
      line: s.line,
      message: `MCP server "${s.name}" has a secret typed into ${f.where} ${f.k} (${mask(f.v)}).`,
    }));
}

export const rule: Rule = {
  id: "PG-MCP-003",
  severity: "medium",
  title: "Secret typed into MCP config",
  risk: "A token or password is written directly into the MCP config. The config gets committed, shared and copied into bug reports, and the secret goes with it.",
  fix: "Reference an environment variable instead, such as `\"GITHUB_TOKEN\": \"${GITHUB_TOKEN}\"`, and document which variables the user must set.",
  example: '{ "env": { "API_TOKEN": "<the real token pasted here>" } }',
  check: (ctx) => ctx.mcpServers.flatMap(inlineSecrets),
};
