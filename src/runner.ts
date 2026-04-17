import { existsSync, readdirSync, statSync } from "fs";
import { resolve, join, basename } from "path";
import { pathToFileURL } from "url";

export async function run(scriptArg: string, args: string[]): Promise<void> {
  let exportName: string | undefined;
  let fileArg = scriptArg;

  const colonIdx = scriptArg.lastIndexOf(":");
  if (colonIdx > -1) {
    const suffix = scriptArg.slice(colonIdx + 1);
    if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(suffix)) {
      exportName = suffix;
      fileArg = scriptArg.slice(0, colonIdx);
    }
  }

  const resolved = resolveScript(fileArg);

  if (!resolved.endsWith(".cli.ts")) {
    throw new Error(`Only .cli.ts files are allowed: "${resolved}"`);
  }

  if (!existsSync(resolved)) {
    throw new Error(`Script not found: "${resolved}"`);
  }

  const mod = await import(pathToFileURL(resolved).href);

  const namedFns = Object.keys(mod).filter(
    (k) => k !== "default" && typeof mod[k] === "function"
  );

  if (exportName !== undefined) {
    if (typeof mod[exportName] !== "function") {
      const available = namedFns.join(", ");
      throw new Error(
        `Export "${exportName}" not found in "${resolved}". Available exports: ${available || "none"}`
      );
    }
    try {
      await mod[exportName](args);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`Script "${resolved}" threw an error: ${message}`);
    }
  } else {
    if (typeof mod.default !== "function") {
      if (namedFns.length > 0) {
        throw new Error(
          `Script must export a default function: "${resolved}". Use script:exportName to call a named export: ${namedFns.join(", ")}`
        );
      }
      throw new Error(`Script must export a default function: "${resolved}"`);
    }
    try {
      await mod.default(args);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`Script "${resolved}" threw an error: ${message}`);
    }
  }
}

export function listScripts(dir: string = process.cwd()): string[] {
  return findScripts(dir);
}

function resolveScript(scriptArg: string): string {
  const withExt = scriptArg.endsWith(".cli.ts") ? scriptArg : `${scriptArg}.cli.ts`;
  const direct = resolve(process.cwd(), withExt);
  if (existsSync(direct)) return direct;

  // Search recursively by filename if direct path not found
  const target = basename(withExt);
  const found = findFile(process.cwd(), target);
  if (found) return found;

  return direct;
}

function findScripts(dir: string): string[] {
  const results: string[] = [];
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return results;
  }

  for (const entry of entries) {
    if (entry === "node_modules" || entry.startsWith(".")) continue;
    const full = join(dir, entry);
    const stat = statSync(full, { throwIfNoEntry: false });
    if (!stat) continue;
    if (stat.isDirectory()) {
      results.push(...findScripts(full));
    } else if (entry.endsWith(".cli.ts")) {
      results.push(full);
    }
  }

  return results;
}

function findFile(dir: string, target: string): string | null {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return null;
  }

  for (const entry of entries) {
    if (entry === "node_modules" || entry.startsWith(".")) continue;
    const full = join(dir, entry);
    const stat = statSync(full, { throwIfNoEntry: false });
    if (!stat) continue;
    if (stat.isDirectory()) {
      const found = findFile(full, target);
      if (found) return found;
    } else if (entry === target) {
      return full;
    }
  }

  return null;
}
