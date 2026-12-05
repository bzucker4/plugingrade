import { parseFrontmatter } from "./frontmatter.js";
import { baseOf, dirOf, joinRel, lineOf, lineOfJsonString, walk } from "./fsutil.js";
import { asArray, asRecord, asString, asStringArray, asStringRecord, isRecord, parseJsonFile } from "./json.js";
import type {
  AgentFile,
  HookCommand,
  JsonFile,
  McpServer,
  PluginManifest,
  ScanContext,
  TextFile,
} from "./types.js";

const INSTRUCTION_FILE_NAMES = new Set(["SKILL.md", "CLAUDE.md", "AGENTS.md"]);
const INSTRUCTION_DIRS = new Set(["agents", "commands"]);
const MANIFEST = ".claude-plugin/plugin.json";
const MARKETPLACE = ".claude-plugin/marketplace.json";
const DEFAULT_HOOKS = "hooks/hooks.json";
const SETTINGS_FILES = [".claude/settings.json", ".claude/settings.local.json"];

// Script paths inside a hook command, with an optional plugin or project variable in front. A path must start
// a word, so the tail of a URL is not read as a path.
// Matches "${CLAUDE_PLUGIN_ROOT}/scripts/check.sh" and "./run.py"; rejects "https://example.com/setup.sh" and "config.json".
// Tester: https://regex101.com/?regex=(%3F%3C!%5B%5Cw%3A%2F.~-%5D)(%3F%3A%5C%24%5C%7B%3FCLAUDE_(%3F%3APLUGIN_ROOT%7CPROJECT_DIR)%5C%7D%3F%5C%2F)%3F%5B%5Cw.%2F~-%5D*%5C.(%3F%3Ash%7Cbash%7Czsh%7Cpy%7Cjs%7Cmjs%7Ccjs%7Cts%7Cps1%7Crb)%5Cb&flags=g&testString=&flavor=javascript
const SCRIPT_REF_RE = /(?<![\w:/.~-])(?:\$\{?CLAUDE_(?:PLUGIN_ROOT|PROJECT_DIR)\}?\/)?[\w./~-]*\.(?:sh|bash|zsh|py|js|mjs|cjs|ts|ps1|rb)\b/g;
// The plugin root variable at the start of a path: matches "${CLAUDE_PLUGIN_ROOT}/x.sh" and "$CLAUDE_PLUGIN_ROOT/x.sh", rejects "./x.sh".
// Tester: https://regex101.com/?regex=%5E%5C%24%5C%7B%3FCLAUDE_PLUGIN_ROOT%5C%7D%3F%5C%2F&flags=&testString=%24%7BCLAUDE_PLUGIN_ROOT%7D%2Fx.sh%0A%24CLAUDE_PLUGIN_ROOT%2Fx.sh&flavor=javascript
export const PLUGIN_ROOT_PREFIX_RE = /^\$\{?CLAUDE_PLUGIN_ROOT\}?\//;
// The project directory variable at the start of a path: matches "${CLAUDE_PROJECT_DIR}/x.sh", rejects "x.sh".
// Tester: https://regex101.com/?regex=%5E%5C%24%5C%7B%3FCLAUDE_PROJECT_DIR%5C%7D%3F%5C%2F&flags=&testString=%24%7BCLAUDE_PROJECT_DIR%7D%2Fx.sh&flavor=javascript
const PROJECT_DIR_PREFIX_RE = /^\$\{?CLAUDE_PROJECT_DIR\}?\//;
// Comma-separated list items: matches the ", " in "Read, Grep", rejects "Read".
// Tester: https://regex101.com/?regex=%5Cs*%2C%5Cs*&flags=&testString=&flavor=javascript
const LIST_SEPARATOR_RE = /\s*,\s*/;

function isAt(path: string, suffix: string): boolean {
  return path === suffix || path.endsWith("/" + suffix);
}

/** Script paths a hook command refers to, as written in the command. */
export function scriptRefs(command: string): string[] {
  return [...command.matchAll(SCRIPT_REF_RE)].map((m) => m[0]);
}

function resolveScript(ref: string, pluginRoot: string): string | null {
  if (PLUGIN_ROOT_PREFIX_RE.test(ref)) return joinRel(pluginRoot, ref.replace(PLUGIN_ROOT_PREFIX_RE, ""));
  if (PROJECT_DIR_PREFIX_RE.test(ref)) return joinRel("", ref.replace(PROJECT_DIR_PREFIX_RE, ""));
  if (ref.startsWith("/") || ref.startsWith("~")) return null;
  return joinRel(pluginRoot, ref);
}

function uniqueByPath(files: TextFile[]): TextFile[] {
  return [...new Map(files.map((f) => [f.path, f])).values()];
}

function lookup(byPath: Map<string, TextFile>, path: string | null): TextFile[] {
  const file = path === null ? undefined : byPath.get(path);
  return file ? [file] : [];
}

interface HookOrigin {
  file: TextFile;
  source: HookCommand["source"];
  pluginRoot: string;
}

function collectHooks(data: unknown, origin: HookOrigin, byPath: Map<string, TextFile>): HookCommand[] {
  const top = asRecord(data);
  const events = isRecord(top.hooks) ? top.hooks : top;
  return Object.entries(events).flatMap(([event, groups]) =>
    asArray(groups).flatMap((g) => {
      const group = asRecord(g);
      const matcher = asString(group.matcher) ?? "";
      return asArray(group.hooks).flatMap((h): HookCommand[] => {
        const command = asString(asRecord(h).command);
        if (!command) return [];
        const scripts = uniqueByPath(
          scriptRefs(command).flatMap((ref) => lookup(byPath, resolveScript(ref, origin.pluginRoot))),
        );
        return [
          {
            file: origin.file.path,
            line: lineOfJsonString(origin.file.content, command),
            event,
            matcher,
            command,
            source: origin.source,
            pluginRoot: origin.pluginRoot,
            scripts,
          },
        ];
      });
    }),
  );
}

function collectServers(data: unknown, file: TextFile): McpServer[] {
  return Object.entries(asRecord(data)).map(([name, value]) => {
    const s = asRecord(value);
    return {
      name,
      file: file.path,
      line: lineOf(file.content, JSON.stringify(name)),
      command: asString(s.command),
      args: asStringArray(s.args),
      url: asString(s.url),
      env: asStringRecord(s.env),
      headers: asStringRecord(s.headers),
    };
  });
}

/** Ancestor folders of a path, nearest first, ending with the scan root (""). */
function ancestors(path: string): string[] {
  const parent = dirOf(path);
  return parent === "" ? [""] : [parent, ...ancestors(parent)];
}

function nearestPluginRoot(path: string, roots: Set<string>, fallback: string): string {
  return ancestors(path).find((d) => roots.has(d)) ?? fallback;
}

/** Paths a manifest field points to: a string or a list of strings, relative to the plugin root. */
function manifestPaths(value: unknown, root: string): string[] {
  const refs = typeof value === "string" ? [value] : asStringArray(value);
  return refs.flatMap((ref) => {
    const p = joinRel(root, ref);
    return p === null ? [] : [p];
  });
}

function parseAgent(file: TextFile): AgentFile {
  const fm = parseFrontmatter(file.content);
  const raw = fm.data?.tools;
  const tools = typeof raw === "string" ? raw.split(LIST_SEPARATOR_RE).filter(Boolean) : (raw ?? null);
  return { file, tools, body: fm.body };
}

function isInstructionFile(path: string): boolean {
  const base = baseOf(path);
  if (INSTRUCTION_FILE_NAMES.has(base)) return true;
  return path.endsWith(".md") && INSTRUCTION_DIRS.has(baseOf(dirOf(path)));
}

/** Reads the repo once and parses everything the rules look at. Throws ScanError on invalid JSON. */
export function discover(root: string, exclude: string[]): ScanContext {
  const files = walk(root, exclude);
  const byPath = new Map(files.map((f) => [f.path, f]));
  const toJson = (file: TextFile): JsonFile => ({ file, data: parseJsonFile(file) });

  const manifests: PluginManifest[] = files
    .filter((f) => isAt(f.path, MANIFEST))
    .map((f) => ({ ...toJson(f), root: dirOf(dirOf(f.path)) }));
  const pluginRoots = new Set(manifests.map((m) => m.root));
  const marketplaces = files.filter((f) => isAt(f.path, MARKETPLACE)).map(toJson);
  const settings = files.filter((f) => SETTINGS_FILES.some((s) => isAt(f.path, s))).map(toJson);

  const defaultHookFiles = files.filter((f) => isAt(f.path, DEFAULT_HOOKS));
  const defaultHookPaths = new Set(defaultHookFiles.map((f) => f.path));
  const pluginHooks = defaultHookFiles.flatMap((f) =>
    collectHooks(parseJsonFile(f), {
      file: f,
      source: "plugin",
      pluginRoot: nearestPluginRoot(f.path, pluginRoots, dirOf(dirOf(f.path))),
    }, byPath),
  );
  const manifestHooks = manifests.flatMap((m) => {
    const value = asRecord(m.data).hooks;
    if (isRecord(value)) return collectHooks(value, { file: m.file, source: "plugin", pluginRoot: m.root }, byPath);
    return manifestPaths(value, m.root)
      .filter((p) => !defaultHookPaths.has(p))
      .flatMap((p) => lookup(byPath, p))
      .flatMap((f) => collectHooks(parseJsonFile(f), { file: f, source: "plugin", pluginRoot: m.root }, byPath));
  });
  const settingsHooks = settings.flatMap((s) =>
    collectHooks(asRecord(s.data).hooks, { file: s.file, source: "settings", pluginRoot: "" }, byPath),
  );

  const mcpFiles = files.filter((f) => baseOf(f.path) === ".mcp.json");
  const mcpFilePaths = new Set(mcpFiles.map((f) => f.path));
  const mcpServers = [
    ...mcpFiles.flatMap((f) => collectServers(asRecord(parseJsonFile(f)).mcpServers, f)),
    ...manifests.flatMap((m) => {
      const value = asRecord(m.data).mcpServers;
      if (isRecord(value)) return collectServers(value, m.file);
      return manifestPaths(value, m.root)
        .filter((p) => !mcpFilePaths.has(p))
        .flatMap((p) => lookup(byPath, p))
        .flatMap((f) => collectServers(asRecord(parseJsonFile(f)).mcpServers, f));
    }),
  ];

  const instructionFiles = files.filter((f) => isInstructionFile(f.path));
  const skillDirs = files.filter((f) => baseOf(f.path) === "SKILL.md").map((f) => dirOf(f.path));
  const agents = files
    .filter((f) => f.path.endsWith(".md") && baseOf(dirOf(f.path)) === "agents")
    .map(parseAgent);
  const gitignoreFile = byPath.get(".gitignore");

  return {
    root,
    files,
    byPath,
    manifests,
    marketplaces,
    hooks: [...pluginHooks, ...manifestHooks, ...settingsHooks],
    mcpServers,
    settings,
    instructionFiles,
    skillDirs,
    agents,
    gitignore: gitignoreFile ? gitignoreFile.lines.map((l) => l.trim()) : null,
  };
}
