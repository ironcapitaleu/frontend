// Writes the Gmail signature of one person as an HTML page.
//
// Run `npm run emails:signature -- "Jane Doe" "Co-founder"`. Open the page in a
// browser, select all, copy, and paste the copy into Gmail, Settings, General,
// Signature. Gmail loads the mark from https://arkadic.com/email/mark-stone.png,
// so paste a signature only after a release to `main` serves that file.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { renderEmailSignature } from "../src/emails/EmailSignature";

const [rawName, rawRole, outputDir = "emails-dist"] = process.argv.slice(2);
const name = rawName?.trim();
const role = rawRole?.trim();

if (!name || !role) {
	console.error('Usage: npm run emails:signature -- "<name>" "<role>" [dir]');
	process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
const path = join(outputDir, "signature.html");
writeFileSync(path, await renderEmailSignature({ name, role }));
console.log(path);
