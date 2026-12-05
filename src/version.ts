import { readFileSync } from "node:fs";
import { asRecord, asString } from "./json.js";

function readVersion(): string {
  const pkg: unknown = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
  return asString(asRecord(pkg).version) ?? "0.0.0";
}

export const TOOL_NAME = "plugingrade";
export const VERSION = readVersion();
export const REPO_URL = "https://github.com/bzucker4/plugingrade";

export function ruleDocUrl(ruleId: string): string {
  return `${REPO_URL}/blob/main/docs/rules/${ruleId}.md`;
}
