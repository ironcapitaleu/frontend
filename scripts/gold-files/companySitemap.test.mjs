import { describe, expect, it } from "vitest";

import { companyPath } from "../../src/lib/company/search";
import { buildCompanySitemap, SITEMAP_URL_LIMIT } from "./companySitemap.mjs";

/**
 * Builds the two gold files from rows of a CIK, its tickers, and whether the
 * company is active.
 *
 * @param {[string, string[], boolean][]} rows
 */
function goldFiles(rows) {
	const cik = rows.map(([value]) => value);
	return {
		companies: {
			columns: { cik, tickers: rows.map(([, tickers]) => tickers) },
		},
		// The two files can list the companies in a different order.
		screener: {
			schema_version: 4,
			columns: {
				cik: cik.toReversed(),
				active: rows.map(([, , active]) => active).toReversed(),
			},
		},
	};
}

/**
 * Builds rows of active companies that have a ticker.
 *
 * @param {number} count
 * @returns {[string, string[], boolean][]}
 */
function rowsWithTicker(count) {
	return Array.from({ length: count }, (_, index) => [`${index}`, ["A"], true]);
}

/** @param {[string, string[], boolean][]} rows */
function addresses(rows) {
	const { companies, screener } = goldFiles(rows);
	const { xml } = buildCompanySitemap(companies, screener);
	return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
}

describe("buildCompanySitemap", () => {
	it("should list only active companies with a ticker when the files hold others", () => {
		const expectedResult = ["https://arkadic.com/companies/AAPL"];

		const result = addresses([
			["0000320193", ["AAPL"], true],
			["0000000001", ["GONE"], false],
			["0000002034", [], true],
		]);

		expect(result).toEqual(expectedResult);
	});

	it("should list every company with a ticker when the screener file has schema version 2", () => {
		const { companies, screener } = goldFiles([
			["0000320193", ["AAPL"], true],
			["0000789019", ["MSFT"], false],
		]);
		const { cik } = screener.columns;

		const expectedResult = 2;

		const result = buildCompanySitemap(companies, {
			schema_version: 2,
			columns: { cik },
		}).count;

		expect(result).toBe(expectedResult);
	});

	it("should give each address the filing date of its own company when the files list the companies in a different order", () => {
		const { companies, screener } = goldFiles([
			["0000320193", ["AAPL"], true],
			["0000789019", ["MSFT"], true],
		]);
		// The screener of `goldFiles` lists Microsoft first.
		screener.columns.latest_filed = ["2026-10-28", "2026-11-03"];

		const expectedResult = [
			"<loc>https://arkadic.com/companies/AAPL</loc><lastmod>2026-11-03</lastmod>",
			"<loc>https://arkadic.com/companies/MSFT</loc><lastmod>2026-10-28</lastmod>",
		];

		const { xml } = buildCompanySitemap(companies, screener);
		const result = [...xml.matchAll(/<url>(.*)<\/url>/g)].map(
			([, entry]) => entry,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give an address no date when the screener file has no column latest_filed", () => {
		const { companies, screener } = goldFiles([["0000320193", ["AAPL"], true]]);

		const expectedResult = false;

		const result = buildCompanySitemap(companies, screener).xml.includes(
			"lastmod",
		);

		expect(result).toBe(expectedResult);
	});

	it("should throw when a screener file of schema version 4 has no column active", () => {
		const { companies, screener } = goldFiles([["0000320193", ["AAPL"], true]]);
		const { cik } = screener.columns;

		const expectedResult =
			"[InvalidCompanySitemap] The sitemap of the company pages is not valid, Reason: 'screener.json has no column active'";

		const result = () =>
			buildCompanySitemap(companies, { schema_version: 4, columns: { cik } });

		expect(result).toThrow(expectedResult);
	});

	it("should name the address of the company page when the first ticker is not valid", () => {
		const listing = {
			cik: "0001652044",
			name: "ALPHABET INC.",
			tickers: ["N/A", "googl", "GOOG"],
		};

		const expectedResult = [`https://arkadic.com${companyPath(listing)}`];

		const result = addresses([[listing.cik, listing.tickers, true]]);

		expect(result).toEqual(expectedResult);
	});

	it("should list every address when the files give as many as the protocol accepts", () => {
		const { companies, screener } = goldFiles(
			rowsWithTicker(SITEMAP_URL_LIMIT),
		);

		const expectedResult = SITEMAP_URL_LIMIT;

		const result = buildCompanySitemap(companies, screener).count;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["no company", 0],
		["more companies than the protocol accepts", SITEMAP_URL_LIMIT + 1],
	])("should throw when the files give %s", (_, count) => {
		const { companies, screener } = goldFiles(rowsWithTicker(count));

		const expectedResult = `[InvalidCompanySitemap] The sitemap of the company pages is not valid, Reason: '${count} addresses, the file needs 1 to 50000'`;

		const result = () => buildCompanySitemap(companies, screener);

		expect(result).toThrow(expectedResult);
	});
});
