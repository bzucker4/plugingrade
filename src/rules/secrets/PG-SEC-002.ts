import { baseOf } from "../../fsutil.js";
import type { RawFinding, Rule } from "../../types.js";

// Env file names that hold real values: matches ".env" and ".env.production", rejects ".env.example" and ".envrc".
// Tester: https://regex101.com/?regex=%5E%5C.env(%3F%3A%5C.(%3F!example%24%7Csample%24%7Ctemplate%24%7Cdist%24)%5B%5Cw.-%5D%2B)%3F%24&flags=&testString=.env%0A.env.production&flavor=javascript
const ENV_FILE_RE = /^\.env(?:\.(?!example$|sample$|template$|dist$)[\w.-]+)?$/;
// .gitignore lines that cover env files: matches ".env", "/.env", ".env*", "*.env" and ".env.*", rejects "!.env" and "env/".
// Tester: https://regex101.com/?regex=%5E%5C%2F%3F(%3F%3A%5C*%5C*%5C%2F)%3F(%3F%3A%5C.env(%3F%3A%5C*%7C%5C.%5C*)%3F%7C%5C*%5C.env)%24&flags=&testString=.env&flavor=javascript
const GITIGNORE_ENV_RE = /^\/?(?:\*\*\/)?(?:\.env(?:\*|\.\*)?|\*\.env)$/;
// The dotenv loader in code: matches "require('dotenv')" and "from dotenv import load_dotenv", rejects "process.exit(0)".
// Tester: https://regex101.com/?regex=%5Cbdotenv%5Cb&flags=&testString=require('dotenv')%0Afrom%20dotenv%20import%20load_dotenv&flavor=javascript
const DOTENV_RE = /\bdotenv\b/;
// Source files where a dotenv import means the project reads a .env file: matches "index.js" and "app.py", rejects "README.md".
// Tester: https://regex101.com/?regex=%5C.(%3F%3Ajs%7Cmjs%7Ccjs%7Cts%7Cmts%7Cpy%7Crb)%24&flags=&testString=index.js%0Aapp.py&flavor=javascript
const CODE_FILE_RE = /\.(?:js|mjs|cjs|ts|mts|py|rb)$/;

export const rule: Rule = {
  id: "PG-SEC-002",
  severity: "medium",
  title: "Env file can be committed",
  risk: "A .env file usually holds API keys. If .gitignore does not exclude it, one `git add .` publishes every key in it. The rule fires when a .env file is present, or when the code loads one (dotenv or a .env.example) and .gitignore has no .env line.",
  fix: "Add `.env` (or `.env*`) to .gitignore, and commit a `.env.example` with placeholder values instead.",
  example: "# .gitignore\nnode_modules/\ndist/\n# no .env line",
  check: (ctx): RawFinding[] => {
    const covered = (ctx.gitignore ?? []).some((l) => GITIGNORE_ENV_RE.test(l));
    if (covered) return [];
    const envFiles = ctx.files.filter((f) => ENV_FILE_RE.test(baseOf(f.path)));
    if (envFiles.length > 0) {
      return envFiles.map((f) => ({
        file: f.path,
        line: 1,
        message: `${f.path} holds environment values and .gitignore does not exclude it.`,
      }));
    }
    const loadsDotenv =
      ctx.files.some((f) => baseOf(f.path) === ".env.example") ||
      ctx.files.some((f) => CODE_FILE_RE.test(f.path) && DOTENV_RE.test(f.content));
    if (!loadsDotenv) return [];
    const message = ctx.gitignore
      ? ".gitignore has no .env entry, so a local .env file could be committed by accident."
      : "The repo has no .gitignore with a .env entry, so a local .env file could be committed by accident.";
    return [{ file: ".gitignore", line: 1, message }];
  },
};
