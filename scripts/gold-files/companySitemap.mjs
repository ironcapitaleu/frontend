import { pageTicker } from "../../src/lib/company/search.ts";

import { InvalidCompanySitemap } from "./errors.mjs";

/** The origin that every address of the sitemap names, on each host that serves the site. */
const ORIGIN = "https://arkadic.com";

/** The most addresses that the sitemap protocol accepts in one file. */
export const SITEMAP_URL_LIMIT = 50_000;

/**
 * Builds the sitemap of the company pages. It lists each active company with a
 * valid ticker, at the address that `companyPath` of the app returns for it.
 *
 * @param {{ columns: { cik: string[], tickers: string[][] } }} companies
 *   The content of `companies.json`.
 * @param {{ schema_version: number, columns: { cik: string[], active?: boolean[] } }} screener
 *   The content of `screener.json`, which says whether a company is active. A
 *   file of schema version 2 has no column `active`, and every company counts
 *   as active there, as in the screener.
 * @returns {{ xml: string, count: number }} The file, and its number of addresses.
 * @throws {InvalidCompanySitemap} If the sitemap holds no address, or more than
 *   {@link SITEMAP_URL_LIMIT}, or if a screener file of a later schema version
 *   has no column `active`.
 */
export function buildCompanySitemap(companies, screener) {
	const { cik, active } = screener.columns;
	const everyCompanyIsActive = screener.schema_version === 2;
	if (!everyCompanyIsActive && active === undefined) {
		throw new InvalidCompanySitemap("screener.json has no column active");
	}

	const activeCiks = new Set(
		cik.filter((_, index) => everyCompanyIsActive || active[index]),
	);
	const symbols = companies.columns.tickers
		.filter((_, index) => activeCiks.has(companies.columns.cik[index]))
		.map((tickers) => pageTicker({ tickers }))
		.filter((symbol) => symbol !== null);
	const count = symbols.length;
	if (count === 0 || count > SITEMAP_URL_LIMIT) {
		throw new InvalidCompanySitemap(
			`${count} addresses, the file needs 1 to ${SITEMAP_URL_LIMIT}`,
		);
	}
	return { xml: sitemapXml(symbols), count };
}

/**
 * A valid ticker holds only letters, digits, `.` and `-`, so the XML needs no
 * escape.
 *
 * @param {string[]} symbols
 * @returns {string}
 */
function sitemapXml(symbols) {
	const urls = symbols.map(
		(symbol) => `  <url><loc>${ORIGIN}/companies/${symbol}</loc></url>\n`,
	);
	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("")}</urlset>
`;
}
