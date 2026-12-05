import type { ScanResult } from "../types.js";

const INDENT = 2;

export function renderJson(result: ScanResult): string {
  return JSON.stringify(result, null, INDENT) + "\n";
}
