// Starts Vitest from the project folder with its true upper and lower case.
// On Windows, a terminal opened at "d:\" instead of "D:\" makes Vitest load twice, and every test file fails.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const real = realpathSync.native(fileURLToPath(new URL("..", import.meta.url)));
const folder = real.charAt(0).toUpperCase() + real.slice(1);
const vitest = join(folder, "node_modules", "vitest", "vitest.mjs");
const { status } = spawnSync(process.execPath, [vitest, ...process.argv.slice(2)], { cwd: folder, stdio: "inherit" });
process.exit(status ?? 1);
