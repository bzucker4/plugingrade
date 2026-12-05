import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const FIXTURES = fileURLToPath(new URL("../../test/fixtures/", import.meta.url));
export const CLI = fileURLToPath(new URL("../src/cli.js", import.meta.url));

/** Writes files into a fresh temp folder and returns its path. Call `cleanup` when done. */
export function makeRepo(files: Record<string, string>): { root: string; cleanup: () => void } {
  const root = mkdtempSync(join(tmpdir(), "plugingrade-test-"));
  Object.entries(files).forEach(([path, content]) => {
    const abs = join(root, path);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  });
  return { root, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

/** A secret-shaped value assembled at runtime, so no secret-shaped string is ever committed. */
export function fakeAwsKeyId(): string {
  return ["AK", "IA", "ABCDEFGHIJ", "234567"].join("");
}
