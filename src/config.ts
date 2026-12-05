import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { asArray, asRecord, asString, asStringArray } from "./json.js";
import { ScanError } from "./types.js";

export const CONFIG_FILE = ".plugingrade.json";

export interface IgnoreEntry {
  rule: string;
  path?: string;
  reason: string;
}

export interface Config {
  exclude: string[];
  ignore: IgnoreEntry[];
}

function toIgnoreEntry(v: unknown): IgnoreEntry[] {
  const e = asRecord(v);
  const rule = asString(e.rule);
  const reason = asString(e.reason);
  if (!rule || !reason) {
    throw new ScanError(`${CONFIG_FILE}: every "ignore" entry needs a "rule" and a "reason".`);
  }
  return [{ rule, path: asString(e.path), reason }];
}

/** Reads .plugingrade.json from the scan root. A missing file means no excludes and no ignores. */
export function loadConfig(root: string): Config {
  const path = join(root, CONFIG_FILE);
  if (!existsSync(path)) return { exclude: [], ignore: [] };
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new ScanError(`${CONFIG_FILE}: invalid JSON (${reason})`);
  }
  const record = asRecord(data);
  return {
    exclude: asStringArray(record.exclude),
    ignore: asArray(record.ignore).flatMap(toIgnoreEntry),
  };
}
