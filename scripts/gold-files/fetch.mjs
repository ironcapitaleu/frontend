// The first step of `npm run build`: puts the gold files into `public/data/`,
// so the site serves `/data/companies.json`, `/data/screener.json`,
// `/data/companies/<cik>.json`, and, if the release holds it,
// `/data/layouts.json`.
//
// The step picks its source by `CF_PAGES_BRANCH`, the branch that Cloudflare
// Pages builds. `deliver.mjs` holds the rules. A local or CI build has no
// branch and copies the fixtures, so it needs no network. To build with the
// latest release of development, run `CF_PAGES_BRANCH=dev npm run build`.
//
// The step logs the number of files. It exits with 1 on a failure, so the
// build fails and Pages keeps the last good deployment.

import { fileURLToPath } from "node:url";

import { deliverGoldFiles } from "./deliver.mjs";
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
