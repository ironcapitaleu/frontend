// The step of `npm run build` after `vite build`: writes the sitemap of the
// company pages, their tabs, and the statements of a test, `dist/sitemap-companies.xml`,
// from the gold files that the build serves. `public/robots.txt` names the file for the crawlers.
//
// The step logs the number of addresses and of companies in the test that have a statement page, and each company file that the app cannot
// read. The sitemap lists such a company at Overview alone. The step exits with 1 on
// a failure, so the build fails and Pages keeps the last good deployment.

import { readFile, writeFile } from "node:fs/promises";

import { withAppModules } from "../appModules.mjs";
import { buildCompanySitemap, listedCompanies } from "./companySitemap.mjs";
import { log } from "./log.mjs";
import { pagesInSitemap, STATEMENT_TEST_CIKS } from "./statementTest.mjs";
import { tabsByCik } from "./tabsByCik.mjs";

const DATA_DIR = "dist/data";
const TARGET = "dist/sitemap-companies.xml";

/** Finds the pages with figures of their own that the sitemap lists, for each CIK of `ciks`. */
async function readPages(ciks) {
	return withAppModules(
		[
			"/src/lib/company/parseCompanyFile.ts",
			"/src/components/company/TabFigures.logic.ts",
		],
		({ parseCompanyFile }, { statementsWithFigures, tabsWithFigures }) =>
			tabsByCik(
				ciks,
				async (cik) => {
					const path = `${DATA_DIR}/companies/${cik}.json`;
					const file = parseCompanyFile(
						JSON.parse(await readFile(path, "utf8")),
					);
					return pagesInSitemap(
						cik,
						tabsWithFigures(file),
						statementsWithFigures(file),
					);
				},
				log,
			),
	);
}

try {
	const [companies, screener] = await Promise.all(
		["companies.json", "screener.json"].map(async (name) =>
			JSON.parse(await readFile(`${DATA_DIR}/${name}`, "utf8")),
		),
	);
	const listed = listedCompanies(companies, screener);
	const pages = await readPages(listed.map(({ cik }) => cik));
	const { xml, count } = buildCompanySitemap(listed, pages);
	await writeFile(TARGET, xml);
	log(
		"info",
		"company_sitemap_written",
		"Wrote the sitemap of the company pages",
		{
			target: TARGET,
			addresses: count,
			testCompanies: listed.filter(
				({ cik }) =>
					STATEMENT_TEST_CIKS.has(cik) &&
					pages.get(cik)?.some(({ statement }) => statement !== undefined),
			).length,
		},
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
