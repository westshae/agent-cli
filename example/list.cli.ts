import { readdirSync, statSync } from "fs";
import { join, relative } from "path";

export default async function (_args: string[]): Promise<void> {
  const scripts = findScripts(process.cwd());

  if (scripts.length === 0) {
    console.log("No .cli.ts scripts found.");
    return;
  }

  console.log(`Available scripts (${scripts.length}):\n`);
  for (const s of scripts) {
    console.log(`  ${relative(process.cwd(), s)}`);
  }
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
