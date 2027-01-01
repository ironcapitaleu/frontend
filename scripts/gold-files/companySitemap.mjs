import { pageTicker } from "../../src/lib/company/search.ts";
import { COMPANY_TABS, tabPath } from "../../src/lib/company/tabs.ts";

import { InvalidCompanySitemap } from "./errors.mjs";

/** The origin that every address of the sitemap names, on each host that serves the site. */
const ORIGIN = "https://arkadic.com";

/** The most addresses that the sitemap protocol accepts in one file. */
export const SITEMAP_URL_LIMIT = 50_000;

/**
 * A company that the sitemap lists: its symbol in the address, and the filing date of its newest report.
 *
 * @typedef {{ cik: string, symbol: string, filed: string | null }} ListedCompany
 */

/**
 * Lists each active company with a valid ticker.
 *
 * @param {{ columns: { cik: string[], tickers: string[][] } }} companies
 *   The content of `companies.json`.
 * @param {{ schema_version: number, columns: { cik: string[], active?: boolean[], latest_filed?: string[] } }} screener
 *   The content of `screener.json`, which says whether a company is active, and
 *   when it filed its newest report. A file of schema version 2 has neither
 *   column. Every company counts as active there, as in the screener, and no
 *   company has a date.
 * @returns {ListedCompany[]}
 * @throws {InvalidCompanySitemap} If a screener file of a later schema version
 *   has no column `active` or no column `latest_filed`.
 */
export function listedCompanies(companies, screener) {
	const { cik: ciks, active, latest_filed: latestFiled } = screener.columns;
	const isVersion2 = screener.schema_version === 2;
	if (!isVersion2 && active === undefined) {
		throw new InvalidCompanySitemap("screener.json has no column active");
	}
	if (!isVersion2 && latestFiled === undefined) {
		throw new InvalidCompanySitemap("screener.json has no column latest_filed");
	}

	const filedByActiveCik = new Map(
		ciks
			.map((cik, index) => [cik, latestFiled?.[index] ?? null])
			.filter((_, index) => isVersion2 || active[index]),
	);
	return companies.columns.tickers
		.map((tickers, index) => ({
			cik: companies.columns.cik[index],
			symbol: pageTicker({ tickers }),
		}))
		.filter(({ cik, symbol }) => symbol !== null && filedByActiveCik.has(cik))
		.map((company) => ({
			...company,
			filed: filedByActiveCik.get(company.cik),
		}));
}

/**
 * Builds the sitemap of the company pages. It lists each company at the address that
 * `companyPath` of the app returns for it. After it come the pages of `pagesByCik`, such as
 * `/companies/AAPL/segments`. Each address carries the filing date of the newest report
 * as `lastmod`, because a new report changes the figures and the filings of the page.
 * The site shows a report only after the next build, so the date can be earlier than
 * the change of the page.
 *
 * @param {ListedCompany[]} listed
 * @param {ReadonlyMap<string, readonly import("../../src/lib/company/tabs.ts").CompanyTab[]>} pagesByCik
 *   The pages with figures by CIK. A company that is not in it gets Overview alone.
 * @returns {{ xml: string, count: number }} The file, and its number of addresses.
 * @throws {InvalidCompanySitemap} If the sitemap holds no address, or more than
 *   {@link SITEMAP_URL_LIMIT}.
 */
export function buildCompanySitemap(listed, pagesByCik) {
	const [overview] = COMPANY_TABS;
	const addresses = listed.flatMap(({ cik, symbol, filed }) =>
		[overview, ...(pagesByCik.get(cik) ?? [])].map((tab) => ({
			path: tabPath(symbol, tab),
			filed,
		})),
	);
	const count = addresses.length;
	if (count === 0 || count > SITEMAP_URL_LIMIT) {
		throw new InvalidCompanySitemap(
			`${count} addresses, the file needs 1 to ${SITEMAP_URL_LIMIT}`,
		);
	}
	return { xml: sitemapXml(addresses), count };
}

/**
 * A valid ticker holds only letters, digits, `.` and `-`, and a date only digits
 * and `-`, so the XML needs no escape.
 *
 * @param {{ path: string, filed: string | null }[]} pages
 * @returns {string}
 */
function sitemapXml(pages) {
	const urls = pages.map(({ path, filed }) => {
		const lastChange = filed === null ? "" : `<lastmod>${filed}</lastmod>`;
		return `  <url><loc>${ORIGIN}${path}</loc>${lastChange}</url>\n`;
	});
	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("")}</urlset>
`;
}
