import { createRequire } from "module";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { run, listScripts } from "./runner.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { version } = require(join(__dirname, "../package.json")) as { version: string };

const [, , scriptArg, ...args] = process.argv;

if (!scriptArg || scriptArg === "--help" || scriptArg === "-h") {
  console.log(`agent-cli v${version}

Usage: agent-cli <script> [args...]

Run a .cli.ts script from the command line. Scripts are discovered by
searching the current directory recursively for files matching the name.

Options:
  --help,    -h  Show this help message
  --version, -v  Print version
  --list,    -l  List all .cli.ts scripts found from the current directory

Examples:
  agent-cli hello World
  agent-cli scripts/deploy --env production`);
  process.exit(scriptArg ? 0 : 1);
}

if (scriptArg === "--version" || scriptArg === "-v") {
  console.log(version);
  process.exit(0);
}

if (scriptArg === "--list" || scriptArg === "-l") {
  const scripts = listScripts();
  if (scripts.length === 0) {
    console.log("No .cli.ts scripts found.");
  } else {
    const { relative } = await import("path");
    console.log(`Available scripts (${scripts.length}):\n`);
    for (const s of scripts) {
      console.log(`  ${relative(process.cwd(), s)}`);
    }
  }
  process.exit(0);
}

run(scriptArg, args).catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
