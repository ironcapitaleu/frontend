// First-load gate: fails when a page loads too much code before it shows, or when a module that
// loads later is back in the first load. Both make the site slow on a phone. The size of the code
// decides, not a load time, because the time changes from run to run on a shared machine.
//
// Usage: node scripts/first-load/check.mjs, after `npm run build`

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import {
	LATER_MODULES,
	LIMITS,
	firstLoadFailures,
	firstLoadFiles,
	totalKb,
} from "./firstLoad.mjs";

const BUILD_DIR = process.argv[2] ?? "dist";
const MANIFEST = join(BUILD_DIR, ".vite/manifest.json");

let manifest;
try {
	manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
} catch (error) {
	console.error(
		`First-load gate could not read ${MANIFEST}. Run \`npm run build\` first. Cause: ${error.code ?? error.message}.`,
	);
	process.exit(1);
}

const sizeKb = (file) =>
	gzipSync(readFileSync(join(BUILD_DIR, file))).length / 1000;

for (const { page, module, limitKb } of LIMITS) {
	const kb = totalKb(firstLoadFiles(manifest, module), sizeKb);
	console.log(`${page}: ${kb.toFixed(1)} KB of ${limitKb} KB`);
}

const failures = firstLoadFailures(manifest, sizeKb, LIMITS, LATER_MODULES);
if (failures.length > 0) {
	console.error(`First-load gate failed:\n${failures.join("\n")}`);
	process.exit(1);
}
console.log("First-load gate passed.");
