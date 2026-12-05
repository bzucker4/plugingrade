import { LINE_BREAK } from "./fsutil.js";

export type FrontmatterValue = string | string[];

export interface Frontmatter {
  data: Record<string, FrontmatterValue> | null;
  body: string;
}

// A frontmatter block at the start of a file: matches "---\nname: x\n---\nbody", rejects "# Title\n---".
// Tester: https://regex101.com/?regex=%5E---%5Cr%3F%5Cn(%5B%5Cs%5CS%5D*%3F)%5Cr%3F%5Cn---%5B%20%5Ct%5D*(%3F%3A%5Cr%3F%5Cn%7C%24)&flags=&testString=---%0Aname%3A%20x%0A---%0Abody&flavor=javascript
const BLOCK_RE = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
// A list item line: matches "  - Read" (captures "Read"), rejects "tools: Read".
// Tester: https://regex101.com/?regex=%5E%5Cs%2B-%5Cs%2B(.*)%24&flags=&testString=%20%20-%20Read&flavor=javascript
const ITEM_RE = /^\s+-\s+(.*)$/;
// A key and value: matches "tools: Read, Grep" (captures "tools" and "Read, Grep"), rejects "  - Read".
// Tester: https://regex101.com/?regex=%5E(%5BA-Za-z0-9_-%5D%2B)%3A%5Cs*(.*)%24&flags=&testString=tools%3A%20Read%2C%20Grep&flavor=javascript
const KEY_VALUE_RE = /^([A-Za-z0-9_-]+):\s*(.*)$/;
// A byte order mark at the start: matches "﻿---", rejects "---".
// Tester: https://regex101.com/?regex=%5E%EF%BB%BF&flags=&testString=%EF%BB%BF---&flavor=javascript
const BOM_RE = /^﻿/;

const MIN_QUOTED_LENGTH = 2;

function unquote(s: string): string {
  const quoted = (s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"));
  return quoted && s.length >= MIN_QUOTED_LENGTH ? s.slice(1, -1) : s;
}

function parseValue(value: string): FrontmatterValue {
  if (value.startsWith("[") && value.endsWith("]")) {
    return value
      .slice(1, -1)
      .split(",")
      .map((s) => unquote(s.trim()))
      .filter(Boolean);
  }
  return unquote(value);
}

interface ParseState {
  data: Record<string, FrontmatterValue>;
  key: string | null;
}

function addLine(state: ParseState, raw: string): ParseState {
  const item = ITEM_RE.exec(raw);
  if (item && state.key) {
    const prev = state.data[state.key];
    const list = Array.isArray(prev) ? prev : [prev].filter(Boolean);
    return { ...state, data: { ...state.data, [state.key]: [...list, unquote(item[1].trim())] } };
  }
  const kv = KEY_VALUE_RE.exec(raw);
  if (!kv) return state;
  return { key: kv[1], data: { ...state.data, [kv[1]]: parseValue(kv[2].trim()) } };
}

/** Minimal YAML frontmatter reader: `key: value`, inline `[a, b]` lists and `- item` lists. */
export function parseFrontmatter(text: string): Frontmatter {
  const normalized = text.replace(BOM_RE, "");
  const m = BLOCK_RE.exec(normalized);
  if (!m) return { data: null, body: normalized };
  const state = m[1].split(LINE_BREAK).reduce<ParseState>(addLine, { data: {}, key: null });
  return { data: state.data, body: normalized.slice(m[0].length) };
}
