import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mkdirSync, writeFileSync, rmSync } from "fs";
import { join } from "path";
import { run, listScripts } from "./runner.js";

const TMP = join(import.meta.dirname, "__test_fixtures__");

const VALID_SCRIPT = join(TMP, "valid.cli.ts");
const THROWS_SCRIPT = join(TMP, "throws.cli.ts");
const NO_DEFAULT_SCRIPT = join(TMP, "nodefault.cli.ts");
const NESTED_DIR = join(TMP, "nested");
const NESTED_SCRIPT = join(NESTED_DIR, "deep.cli.ts");

beforeAll(() => {
  mkdirSync(NESTED_DIR, { recursive: true });
  writeFileSync(VALID_SCRIPT, `export default async function(args: string[]) { (globalThis as any).__lastArgs = args; }`);
  writeFileSync(THROWS_SCRIPT, `export default async function() { throw new Error("boom"); }`);
  writeFileSync(NO_DEFAULT_SCRIPT, `export const foo = 1;`);
  writeFileSync(NESTED_SCRIPT, `export default async function() {}`);
});

afterAll(() => {
  rmSync(TMP, { recursive: true, force: true });
});

describe("run()", () => {
  it("rejects missing scripts", async () => {
    await expect(run(join(TMP, "missing.cli.ts"), [])).rejects.toThrow("Script not found");
  });

  it("rejects scripts without a default export function", async () => {
    await expect(run(NO_DEFAULT_SCRIPT, [])).rejects.toThrow("must export a default function");
  });

  it("executes a valid script and passes args", async () => {
    await expect(run(VALID_SCRIPT, ["a", "b"])).resolves.toBeUndefined();
    expect((globalThis as any).__lastArgs).toEqual(["a", "b"]);
  });

  it("wraps script errors with context", async () => {
    await expect(run(THROWS_SCRIPT, [])).rejects.toThrow(/threw an error.*boom/);
  });
});

describe("listScripts()", () => {
  it("finds all .cli.ts files recursively", () => {
    const scripts = listScripts(TMP);
    const names = scripts.map((s) => s.replace(/\\/g, "/").split("/").pop());
    expect(names).toContain("valid.cli.ts");
    expect(names).toContain("throws.cli.ts");
    expect(names).toContain("deep.cli.ts");
    expect(names).toContain("nodefault.cli.ts");
  });

  it("returns empty array for empty directory", () => {
    const empty = join(TMP, "empty");
    mkdirSync(empty, { recursive: true });
    expect(listScripts(empty)).toEqual([]);
  });
});
