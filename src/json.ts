import { ScanError, type TextFile } from "./types.js";

export type JsonRecord = Record<string, unknown>;

export function isRecord(v: unknown): v is JsonRecord {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

export function asRecord(v: unknown): JsonRecord {
  return isRecord(v) ? v : {};
}

export function asString(v: unknown): string | undefined {
  return typeof v === "string" ? v : undefined;
}

export function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

export function asStringArray(v: unknown): string[] {
  return asArray(v).filter((x): x is string => typeof x === "string");
}

/** Keeps only string values, so env and header maps can be checked safely. */
export function asStringRecord(v: unknown): Record<string, string> {
  return Object.fromEntries(
    Object.entries(asRecord(v)).filter((e): e is [string, string] => typeof e[1] === "string"),
  );
}

export function parseJsonFile(file: TextFile): unknown {
  try {
    return JSON.parse(file.content);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new ScanError(`${file.path}: invalid JSON (${reason})`);
  }
}
