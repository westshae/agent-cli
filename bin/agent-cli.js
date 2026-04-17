#!/usr/bin/env node
import { spawnSync } from "child_process";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const isWindows = process.platform === "win32";
const tsxBin = join(__dirname, `../node_modules/.bin/tsx${isWindows ? ".cmd" : ""}`);
const index = join(__dirname, "../src/index.ts");

const { status } = spawnSync(tsxBin, [index, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: process.env,
  shell: isWindows,
});

process.exit(status ?? 0);
