// The step of `npm run build` after `vite build`: writes the sitemap of the
// company pages and their tabs, `dist/sitemap-companies.xml`, from the gold files
// that the build serves. `public/robots.txt` names the file for the crawlers.
//
// The step logs the number of addresses, and the number of company files that the
// app cannot read. Such a company gets no tab in the sitemap. The step exits with
// 1 on a failure, so the build fails and Pages keeps the last good deployment.

import { readFile, writeFile } from "node:fs/promises";

import { withAppModules } from "../appModules.mjs";
import { buildCompanySitemap } from "./companySitemap.mjs";
import { log } from "./log.mjs";

const DATA_DIR = "dist/data";
const TARGET = "dist/sitemap-companies.xml";

/** Lists the last part of the address of each tab with figures, for each CIK of `ciks`. */
async function readTabs(ciks) {
	return withAppModules(
		[
			"/src/lib/company/parseCompanyFile.ts",
			"/src/components/company/TabFigures.logic.ts",
		],
		async ({ parseCompanyFile }, { tabsWithFigures }) => {
			const segmentsByCik = new Map();
			let unreadable = 0;
			// One file at a time, so the step never holds the data of all companies in memory.
			for (const cik of ciks) {
				try {
					const text = await readFile(
						`${DATA_DIR}/companies/${cik}.json`,
						"utf8",
					);
					const tabs = tabsWithFigures(parseCompanyFile(JSON.parse(text)));
					segmentsByCik.set(
						cik,
						tabs.map(({ segment }) => segment),
					);
				} catch {
					unreadable += 1;
				}
			}
			return { segmentsByCik, unreadable };
		},
	);
}

try {
	const [companies, screener] = await Promise.all(
		["companies.json", "screener.json"].map(async (name) =>
			JSON.parse(await readFile(`${DATA_DIR}/${name}`, "utf8")),
		),
	);
	const { segmentsByCik, unreadable } = await readTabs(companies.columns.cik);
	const { xml, count } = buildCompanySitemap(
		companies,
		screener,
		segmentsByCik,
	);
	await writeFile(TARGET, xml);
	log(
		"info",
		"company_sitemap_written",
		"Wrote the sitemap of the company pages",
		{ target: TARGET, addresses: count, unreadable_companies: unreadable },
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
