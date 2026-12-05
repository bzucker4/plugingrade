import { lstatSync, readdirSync, readFileSync, type Dirent } from "node:fs";
import { join, relative, sep } from "node:path";
import type { TextFile } from "./types.js";

const SKIP_DIRS = new Set([".git", "node_modules"]);
const MAX_BYTES = 1_000_000;

export function toPosix(p: string): string {
  return p.split(sep).join("/");
}

/** Directory part of a relative posix path ("" at the root). */
export function dirOf(p: string): string {
  const i = p.lastIndexOf("/");
  return i < 0 ? "" : p.slice(0, i);
}

export function baseOf(p: string): string {
  return p.slice(p.lastIndexOf("/") + 1);
}

/** Join relative posix paths and resolve "." and "..". Returns null if the result leaves the root. */
export function joinRel(base: string, rel: string): string | null {
  const start: string[] | null = base ? base.split("/") : [];
  const parts = rel.split("/").reduce<string[] | null>((acc, seg) => {
    if (acc === null || seg === "" || seg === ".") return acc;
    if (seg === "..") return acc.length === 0 ? null : acc.slice(0, -1);
    return [...acc, seg];
  }, start);
  return parts === null ? null : parts.join("/");
}

const GLOB_TOKENS: Record<string, string> = {
  // Tester: https://regex101.com/?regex=%22%3A%20%22(%3F%3A.*&flags=&testString=&flavor=javascript
  "**/": "(?:.*/)?",
  "**": ".*",
  "*": "[^/]*",
  "?": "[^/]",
};

// Splits a glob into tokens: "**/", "**", "*", "?" and regex metacharacters to escape.
// Matches "**/" in "test/**/x.sh" and "." in "a.json"; leaves plain letters like "abc" alone.
// Tester: https://regex101.com/?regex=%5C*%5C*%5C%2F%7C%5C*%5C*%7C%5C*%7C%5C%3F%7C%5B.%2B%5E%24%7B%7D()%7C%5B%5C%5D%5C%5C%5D&flags=g&testString=&flavor=javascript
const GLOB_TOKEN_RE = /\*\*\/|\*\*|\*|\?|[.+^${}()|[\]\\]/g;

export function globToRegExp(glob: string): RegExp {
  const body = glob.replace(GLOB_TOKEN_RE, (tok) => GLOB_TOKENS[tok] ?? "\\" + tok);
  // Whole-path match of the converted glob: "test/**" matches "test/a/b.json", rejects "src/test/a.json".
  // Tester: https://regex101.com/?regex=%5Etest%5C%2F.*%24&testString=test%2Fa%2Fb.json&flavor=javascript
  return new RegExp("^" + body + "$");
}

// Leading "./" in a pattern: matches "./test" (removes "./"), rejects "test".
// Tester: https://regex101.com/?regex=%5E%5C.%5C%2F&flags=&testString=.%2Ftest&flavor=javascript
const LEADING_DOT_SLASH = /^\.\//;
// Trailing slashes: matches "test/fixtures/" (removes "/"), rejects "test/fixtures".
// Tester: https://regex101.com/?regex=%5C%2F%2B%24&flags=&testString=test%2Ffixtures%2F&flavor=javascript
const TRAILING_SLASHES = /\/+$/;

/** True if `path` matches a glob, or sits inside a folder named by a plain pattern. */
export function matchesAny(path: string, patterns: string[]): boolean {
  return patterns.some((p) => {
    const clean = p.replace(LEADING_DOT_SLASH, "").replace(TRAILING_SLASHES, "");
    if (!clean) return false;
    return path === clean || path.startsWith(clean + "/") || globToRegExp(clean).test(path);
  });
}

// Line breaks, Unix or Windows: matches "\n" and "\r\n", rejects a lone "\r" mid-line text like "a\rb".
// Tester: https://regex101.com/?regex=%5Cr%3F%5Cn&flags=&testString=%0A%0A%5Cr%0A&flavor=javascript
export const LINE_BREAK = /\r?\n/;

function readTextFile(root: string, abs: string): TextFile | null {
  if (lstatSync(abs).size > MAX_BYTES) return null;
  const buf = readFileSync(abs);
  if (buf.includes(0)) return null;
  const content = buf.toString("utf8");
  return { path: toPosix(relative(root, abs)), abs, content, lines: content.split(LINE_BREAK) };
}

function visit(root: string, dir: string, exclude: string[]): TextFile[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((ent: Dirent): TextFile[] => {
    const abs = join(dir, ent.name);
    if (matchesAny(toPosix(relative(root, abs)), exclude) || ent.isSymbolicLink()) return [];
    if (ent.isDirectory()) return SKIP_DIRS.has(ent.name) ? [] : visit(root, abs, exclude);
    if (!ent.isFile()) return [];
    const file = readTextFile(root, abs);
    return file ? [file] : [];
  });
}

function comparePaths(a: TextFile, b: TextFile): number {
  if (a.path === b.path) return 0;
  return a.path < b.path ? -1 : 1;
}

/** Every text file under root, skipping .git, node_modules, symlinks, binaries and files over 1 MB. */
export function walk(root: string, exclude: string[]): TextFile[] {
  return visit(root, root, exclude).sort(comparePaths);
}

/** 1-based line of the first occurrence of `needle`, or 1 if it is not found. */
export function lineOf(text: string, needle: string): number {
  const i = needle ? text.indexOf(needle) : -1;
  if (i < 0) return 1;
  return text.slice(0, i).split("\n").length;
}

/** Line of a JSON string value, searching for its escaped form. */
export function lineOfJsonString(text: string, value: string): number {
  return lineOf(text, JSON.stringify(value).slice(1, -1));
}
