// The step of `npm run build` after `vite build`: writes the sitemap of the
// company pages, `dist/sitemap-companies.xml`, from the gold files that the
// build serves. `public/robots.txt` names the file for the crawlers.
//
// The step logs the number of addresses. It exits with 1 on a failure, so the
// build fails and Pages keeps the last good deployment.

import { readFile, writeFile } from "node:fs/promises";

import { buildCompanySitemap } from "./companySitemap.mjs";
import { log } from "./log.mjs";

const DATA_DIR = "dist/data";
const TARGET = "dist/sitemap-companies.xml";

try {
	const [companies, screener] = await Promise.all(
		["companies.json", "screener.json"].map(async (name) =>
			JSON.parse(await readFile(`${DATA_DIR}/${name}`, "utf8")),
		),
	);
	const { xml, count } = buildCompanySitemap(companies, screener);
	await writeFile(TARGET, xml);
	log(
		"info",
		"company_sitemap_written",
		"Wrote the sitemap of the company pages",
		{ target: TARGET, addresses: count },
	);
} catch (error) {
	log(
		"error",
		"company_sitemap_failed",
		"Failed to write the sitemap of the company pages",
		{
			error: error instanceof Error ? error.message : `${error}`,
		},
	);
	process.exitCode = 1;
}
