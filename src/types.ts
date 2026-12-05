export type Severity = "critical" | "high" | "medium" | "low";

export const SEVERITIES: Severity[] = ["critical", "high", "medium", "low"];

export type Grade = "A" | "B" | "C" | "D" | "F";

/** A text file found in the scanned repo. `path` is relative to the scan root, with forward slashes. */
export interface TextFile {
  path: string;
  abs: string;
  content: string;
  lines: string[];
}

/** One hook command, from a plugin's hooks.json, a plugin.json, or a .claude/settings file. */
export interface HookCommand {
  file: string;
  line: number;
  event: string;
  matcher: string;
  command: string;
  source: "plugin" | "settings";
  /** Plugin root relative to the scan root ("" for the scan root itself). */
  pluginRoot: string;
  /** Script files in the repo that the command runs. */
  scripts: TextFile[];
}

export interface McpServer {
  name: string;
  file: string;
  line: number;
  command?: string;
  args: string[];
  url?: string;
  env: Record<string, string>;
  headers: Record<string, string>;
}

export interface JsonFile {
  file: TextFile;
  /** Parsed JSON from a third-party repo; narrow it with the helpers in json.ts. */
  data: unknown;
}

export interface PluginManifest extends JsonFile {
  /** Plugin root relative to the scan root ("" for the scan root itself). */
  root: string;
}

export interface AgentFile {
  file: TextFile;
  /** null when the frontmatter has no `tools` field, which gives the agent every tool. */
  tools: string[] | null;
  body: string;
}

export interface ScanContext {
  root: string;
  files: TextFile[];
  byPath: Map<string, TextFile>;
  manifests: PluginManifest[];
  marketplaces: JsonFile[];
  hooks: HookCommand[];
  mcpServers: McpServer[];
  settings: JsonFile[];
  instructionFiles: TextFile[];
  skillDirs: string[];
  agents: AgentFile[];
  gitignore: string[] | null;
}

export interface RawFinding {
  file: string;
  line: number;
  message: string;
}

export interface Rule {
  id: string;
  severity: Severity;
  title: string;
  risk: string;
  fix: string;
  example: string;
  check(ctx: ScanContext): RawFinding[];
}

export interface Finding extends RawFinding {
  ruleId: string;
  severity: Severity;
  suppressed?: { reason: string; source: "inline" | "config" };
}

export interface Score {
  points: number;
  grade: Grade;
  counts: Record<Severity, number>;
  suppressed: number;
}

export interface ScanResult {
  tool: { name: string; version: string };
  root: string;
  filesScanned: number;
  findings: Finding[];
  score: Score;
}

/** A problem that stops the scan itself, such as an unreadable manifest. Exit code 2. */
export class ScanError extends Error {}
