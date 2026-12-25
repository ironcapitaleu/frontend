import { pageTicker } from "../../src/lib/company/search.ts";

import { InvalidCompanySitemap } from "./errors.mjs";

/** The origin that every address of the sitemap names, on each host that serves the site. */
const ORIGIN = "https://arkadic.com";

/** The most addresses that the sitemap protocol accepts in one file. */
export const SITEMAP_URL_LIMIT = 50_000;

/**
 * Builds the sitemap of the company pages. It lists each active company with a
 * valid ticker, at the address that `companyPath` of the app returns for it. Each
 * address carries the filing date of the newest report as its last change, because
 * a new report changes the figures and the filings of the page. The date of the
 * build says nothing about the page, so it never appears.
 *
 * @param {{ columns: { cik: string[], tickers: string[][] } }} companies
 *   The content of `companies.json`.
 * @param {{ schema_version: number, columns: { cik: string[], active?: boolean[], latest_filed?: (string | null)[] } }} screener
 *   The content of `screener.json`, which says whether a company is active, and
 *   when it filed its newest report. A file of schema version 2 has neither
 *   column. Every company counts as active there, as in the screener, and no
 *   address carries a date.
 * @returns {{ xml: string, count: number }} The file, and its number of addresses.
 * @throws {InvalidCompanySitemap} If the sitemap holds no address, or more than
 *   {@link SITEMAP_URL_LIMIT}, or if a screener file of a later schema version
 *   has no column `active`.
 */
export function buildCompanySitemap(companies, screener) {
	const { cik, active, latest_filed: latestFiled } = screener.columns;
	const everyCompanyIsActive = screener.schema_version === 2;
	if (!everyCompanyIsActive && active === undefined) {
		throw new InvalidCompanySitemap("screener.json has no column active");
	}

	const filedByActiveCik = new Map(
		cik
			.map((value, index) => [value, latestFiled?.[index] ?? null])
			.filter((_, index) => everyCompanyIsActive || active[index]),
	);
	const pages = companies.columns.tickers
		.map((tickers, index) => ({
			cik: companies.columns.cik[index],
			symbol: pageTicker({ tickers }),
		}))
		.filter(({ cik, symbol }) => symbol !== null && filedByActiveCik.has(cik))
		.map(({ cik, symbol }) => ({ symbol, filed: filedByActiveCik.get(cik) }));
	const count = pages.length;
	if (count === 0 || count > SITEMAP_URL_LIMIT) {
		throw new InvalidCompanySitemap(
			`${count} addresses, the file needs 1 to ${SITEMAP_URL_LIMIT}`,
		);
	}
	return { xml: sitemapXml(pages), count };
}

/**
 * A valid ticker holds only letters, digits, `.` and `-`, so the XML needs no
 * escape.
 *
 * @param {{ symbol: string, filed: string | null }[]} pages
 * @returns {string}
 */
function sitemapXml(pages) {
	const urls = pages.map(({ symbol, filed }) => {
		const lastChange = filed === null ? "" : `<lastmod>${filed}</lastmod>`;
		return `  <url><loc>${ORIGIN}/companies/${symbol}</loc>${lastChange}</url>\n`;
	});
	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("")}</urlset>
`;
}
