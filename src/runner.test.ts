import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mkdirSync, writeFileSync, rmSync } from "fs";
import { join } from "path";
import { run, listScripts } from "./runner.js";

const TMP = join(import.meta.dirname, "__test_fixtures__");

const VALID_SCRIPT = join(TMP, "valid.cli.ts");
const THROWS_SCRIPT = join(TMP, "throws.cli.ts");
const NO_DEFAULT_SCRIPT = join(TMP, "nodefault.cli.ts");
const MULTI_SCRIPT = join(TMP, "multi.cli.ts");
const NESTED_DIR = join(TMP, "nested");
const NESTED_SCRIPT = join(NESTED_DIR, "deep.cli.ts");

beforeAll(() => {
  mkdirSync(NESTED_DIR, { recursive: true });
  writeFileSync(VALID_SCRIPT, `export default async function(args: string[]) { (globalThis as any).__lastArgs = args; }`);
  writeFileSync(THROWS_SCRIPT, `export default async function() { throw new Error("boom"); }`);
  writeFileSync(NO_DEFAULT_SCRIPT, `export const foo = 1;`);
  writeFileSync(MULTI_SCRIPT, `export async function alpha(args: string[]) { (globalThis as any).__lastExport = "alpha"; (globalThis as any).__lastArgs = args; }\nexport async function beta(args: string[]) { (globalThis as any).__lastExport = "beta"; (globalThis as any).__lastArgs = args; }`);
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

  it("runs a named export via script:exportName syntax", async () => {
    await expect(run(`${MULTI_SCRIPT}:alpha`, ["x"])).resolves.toBeUndefined();
    expect((globalThis as any).__lastExport).toBe("alpha");
    expect((globalThis as any).__lastArgs).toEqual(["x"]);
  });

  it("runs a different named export from the same file", async () => {
    await expect(run(`${MULTI_SCRIPT}:beta`, [])).resolves.toBeUndefined();
    expect((globalThis as any).__lastExport).toBe("beta");
  });

  it("rejects a missing named export and lists available ones", async () => {
    await expect(run(`${MULTI_SCRIPT}:missing`, [])).rejects.toThrow(
      /Export "missing" not found.*Available exports: alpha, beta/
    );
  });

  it("rejects no-default script and lists named function exports", async () => {
    await expect(run(MULTI_SCRIPT, [])).rejects.toThrow(
      /must export a default function.*script:exportName.*alpha, beta/
    );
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
