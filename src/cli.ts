#!/usr/bin/env node
import { realpathSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderBadge } from "./report/badge.js";
import { renderJson } from "./report/json.js";
import { renderSarif } from "./report/sarif.js";
import { renderText } from "./report/text.js";
import { RULES } from "./rules/index.js";
import { scan } from "./scan.js";
import { SEVERITIES, ScanError, type ScanResult, type Severity } from "./types.js";
import { VERSION } from "./version.js";

const EXIT_ERROR = 2;
const EXIT = { ok: 0, findings: 1, error: EXIT_ERROR } as const;
const JSON_INDENT = "  ";
const FORMATS = ["text", "json", "sarif"] as const;
type Format = (typeof FORMATS)[number];
type FailOn = Severity | "none";

const HELP = `PluginGrade ${VERSION}: security grades for Claude Code plugins, skills and marketplaces.

Usage:
  plugingrade scan [path] [options]
  plugingrade rules [--format json]
  plugingrade --version

Scan options:
  --format <text|json|sarif>   Report written to stdout (default: text)
  --output <file>              Write the report to a file instead of stdout
  --fail-on <level>            Exit 1 if any finding is at or above: critical, high, medium, low, none (default: none)
  --json <file>                Also write the JSON report to a file
  --sarif <file>               Also write a SARIF report to a file
  --badge <file>               Also write a shields.io endpoint badge file
  --no-color                   Plain text output

Exit codes: 0 no findings at or above --fail-on, 1 at least one, 2 the scan could not run.
`;

class UsageError extends ScanError {}

interface ScanOptions {
  path: string;
  format: Format;
  output?: string;
  failOn: FailOn;
  json?: string;
  sarif?: string;
  badge?: string;
  color: boolean;
}

const VALUE_FLAGS = new Set(["--format", "--output", "--fail-on", "--json", "--sarif", "--badge"]);

function parseFlags(args: string[]): { flags: Map<string, string>; positional: string[]; noColor: boolean } {
  const state = args.reduce<{ flags: Map<string, string>; positional: string[]; noColor: boolean; pending?: string }>(
    (acc, arg) => {
      if (acc.pending) {
        acc.flags.set(acc.pending, arg);
        return { ...acc, pending: undefined };
      }
      if (arg === "--no-color") return { ...acc, noColor: true };
      if (VALUE_FLAGS.has(arg)) return { ...acc, pending: arg };
      if (arg.startsWith("--")) throw new UsageError(`Unknown option ${arg}. Run plugingrade --help.`);
      return { ...acc, positional: [...acc.positional, arg] };
    },
    { flags: new Map(), positional: [], noColor: false },
  );
  if (state.pending) throw new UsageError(`${state.pending} needs a value.`);
  return state;
}

function oneOf<T extends string>(value: string, allowed: readonly T[], flag: string): T {
  const match = allowed.find((a) => a === value);
  if (!match) throw new UsageError(`${flag} must be one of: ${allowed.join(", ")}.`);
  return match;
}

function parseScanOptions(args: string[]): ScanOptions {
  const { flags, positional, noColor } = parseFlags(args);
  if (positional.length > 1) throw new UsageError("scan takes one path.");
  return {
    path: positional[0] ?? ".",
    format: oneOf(flags.get("--format") ?? "text", FORMATS, "--format"),
    output: flags.get("--output"),
    failOn: oneOf<FailOn>(flags.get("--fail-on") ?? "none", [...SEVERITIES, "none"], "--fail-on"),
    json: flags.get("--json"),
    sarif: flags.get("--sarif"),
    badge: flags.get("--badge"),
    color: !noColor && !flags.has("--output") && process.stdout.isTTY === true && !process.env.NO_COLOR,
  };
}

const RENDERERS: Record<Format, (r: ScanResult, color: boolean) => string> = {
  text: renderText,
  json: renderJson,
  sarif: renderSarif,
};

function failsGate(result: ScanResult, failOn: FailOn): boolean {
  if (failOn === "none") return false;
  const limit = SEVERITIES.indexOf(failOn);
  return result.findings.some((f) => !f.suppressed && SEVERITIES.indexOf(f.severity) <= limit);
}

function runScan(args: string[]): number {
  const opts = parseScanOptions(args);
  const result = scan(opts.path);
  const report = RENDERERS[opts.format](result, opts.color);
  if (opts.output) writeFileSync(opts.output, report);
  else process.stdout.write(report);
  if (opts.json) writeFileSync(opts.json, renderJson(result));
  if (opts.sarif) writeFileSync(opts.sarif, renderSarif(result));
  if (opts.badge) writeFileSync(opts.badge, renderBadge(result));
  return failsGate(result, opts.failOn) ? EXIT.findings : EXIT.ok;
}

function runRules(args: string[]): number {
  const { flags } = parseFlags(args);
  const format = oneOf(flags.get("--format") ?? "text", ["text", "json"] as const, "--format");
  if (format === "json") {
    const rules = RULES.map(({ id, severity, title, risk, fix }) => ({ id, severity, title, risk, fix }));
    process.stdout.write(JSON.stringify({ rules }, null, JSON_INDENT) + "\n");
    return EXIT.ok;
  }
  const RULE_ID_WIDTH = 12;
  const SEVERITY_WIDTH = 10;
  RULES.forEach((r) => process.stdout.write(`${r.id.padEnd(RULE_ID_WIDTH)}${r.severity.padEnd(SEVERITY_WIDTH)}${r.title}\n`));
  return EXIT.ok;
}

const COMMANDS: Record<string, (args: string[]) => number> = {
  scan: runScan,
  rules: runRules,
  "--version": () => {
    process.stdout.write(`${VERSION}\n`);
    return EXIT.ok;
  },
  "--help": () => {
    process.stdout.write(HELP);
    return EXIT.ok;
  },
};

export function main(argv: string[]): number {
  const [command = "--help", ...rest] = argv;
  const handler = COMMANDS[command === "-h" ? "--help" : command];
  try {
    if (!handler) throw new UsageError(`Unknown command "${command}". Run plugingrade --help.`);
    return handler(rest);
  } catch (err) {
    if (err instanceof ScanError) {
      process.stderr.write(`plugingrade: ${err.message}\n`);
      return EXIT.error;
    }
    throw err;
  }
}

function isEntryPoint(): boolean {
  const invoked = process.argv[1];
  return invoked !== undefined && realpathSync(invoked) === realpathSync(fileURLToPath(import.meta.url));
}

/** process.argv starts with the node binary and this script's path. */
const FIRST_USER_ARG = 2;

if (isEntryPoint()) process.exitCode = main(process.argv.slice(FIRST_USER_ARG));
