// The first step of `npm run build`: puts the gold files into `public/data/`,
// so the site serves `/data/companies.json`, `/data/screener.json`,
// `/data/companies/<cik>.json`, and `/data/layouts.json`. Then it moves the
// filed facts out of the company files into `/data/facts/<n>.json`, and writes
// `/data/listed-companies.json`, the companies of the page `/companies`.
//
// The step picks its source by `CF_PAGES_BRANCH`, the branch that Cloudflare
// Pages builds. `deliver.mjs` holds the rules. A local or CI build has no
// branch and copies the fixtures, so it needs no network. To build with the
// latest release of development, run `CF_PAGES_BRANCH=dev npm run build`.
//
// The step logs the number of files. It exits with 1 on a failure, so the
// build fails and Pages keeps the last good deployment.

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { withAppModules } from "../appModules.mjs";
import { deliverGoldFiles } from "./deliver.mjs";
import { writeFactsFiles } from "./factsFiles.mjs";
import { buildListedFile, LISTED_FILE } from "./listedFile.mjs";
import { log } from "./log.mjs";

const TARGET_DIR = "public/data";
const FIXTURES_DIR = fileURLToPath(new URL("./fixtures", import.meta.url));

try {
	const result = await deliverGoldFiles({
		branch: process.env.CF_PAGES_BRANCH,
		fetch,
		targetDir: TARGET_DIR,
		fixturesDir: FIXTURES_DIR,
		log,
	});
	log("info", "gold_files_delivered", "Put the gold files into the site", {
		target: TARGET_DIR,
		...result,
	});
	const facts = await withAppModules(
		["/src/lib/company/parseCompanyFile.ts"],
		({ parseCompanyOrigins }) =>
			writeFactsFiles(TARGET_DIR, parseCompanyOrigins),
	);
	log("info", "facts_files_written", "Moved the filed facts to their files", {
		target: TARGET_DIR,
		...facts,
	});
	const [companies, screener] = await Promise.all(
		["companies.json", "screener.json"].map(async (file) =>
			JSON.parse(await readFile(`${TARGET_DIR}/${file}`, "utf8")),
		),
	);
	const listed = buildListedFile(companies, screener);
	await writeFile(`${TARGET_DIR}/${LISTED_FILE}`, JSON.stringify(listed));
	log("info", "listed_file_written", "Wrote the list of active companies", {
		target: TARGET_DIR,
		companies: listed.columns.cik.length,
	});
} catch (error) {
	log(
		"error",
		"gold_files_failed",
		"Failed to put the gold files into the site",
		{
			error: error instanceof Error ? error.message : `${error}`,
		},
	);
	process.exitCode = 1;
}
