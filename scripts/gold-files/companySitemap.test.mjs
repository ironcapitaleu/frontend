import { describe, expect, it } from "vitest";

import { companyPath } from "../../src/lib/company/search";
import { COMPANY_TABS, tabPath } from "../../src/lib/company/tabs";
import {
	buildCompanySitemap,
	listedCompanies,
	SITEMAP_URL_LIMIT,
} from "./companySitemap.mjs";

/** No company has a tab with figures. */
const NO_TABS = new Map();

/** Builds the sitemap from the two gold files, as the step does. */
function buildFrom({ companies, screener }, tabs = NO_TABS) {
	return buildCompanySitemap(listedCompanies(companies, screener), tabs);
}

/**
 * Builds the two gold files from rows of a CIK, its tickers, whether the company
 * is active, and the filing date of its newest report.
 *
 * @param {[string, string[], boolean, string?][]} rows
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
				latest_filed: rows
					.map(([, , , filed]) => filed ?? "2026-10-30")
					.toReversed(),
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
	const { xml } = buildFrom(goldFiles(rows));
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

	it("should list the tabs of a company after its page when they have figures", () => {
		const [, financials, segments] = COMPANY_TABS;
		const files = goldFiles([
			["0000320193", ["AAPL"], true],
			["0000789019", ["MSFT"], true],
		]);
		const tabs = new Map([["0000320193", [financials, segments]]]);

		const expectedResult = [
			"/companies/AAPL",
			tabPath("AAPL", financials),
			tabPath("AAPL", segments),
			"/companies/MSFT",
		];

		const { xml } = buildFrom(files, tabs);
		const result = [...xml.matchAll(/arkadic\.com([^<]+)<\/loc>/g)].map(
			([, path]) => path,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should throw when the tabs lift the number of addresses above the limit", () => {
		const files = goldFiles(rowsWithTicker(SITEMAP_URL_LIMIT));
		const tabs = new Map([["0", [COMPANY_TABS[1]]]]);

		const expectedResult = `Reason: '${SITEMAP_URL_LIMIT + 1} addresses`;

		const result = () => buildFrom(files, tabs);

		expect(result).toThrow(expectedResult);
	});

	it("should list every company with a ticker when the screener file has schema version 2", () => {
		const { companies, screener } = goldFiles([
			["0000320193", ["AAPL"], true],
			["0000789019", ["MSFT"], false],
		]);
		const { cik } = screener.columns;

		const expectedResult = 2;

		const result = buildFrom({
			companies,
			screener: { schema_version: 2, columns: { cik } },
		}).count;

		expect(result).toBe(expectedResult);
	});

	it("should give each address the filing date of its own company when the files list the companies in a different order", () => {
		const { companies, screener } = goldFiles([
			["0000320193", ["AAPL"], true, "2026-11-03"],
			["0000789019", ["MSFT"], true, "2026-10-28"],
			["0000000001", ["GONE"], false, "2024-02-02"],
		]);

		const expectedResult = [
			"<loc>https://arkadic.com/companies/AAPL</loc><lastmod>2026-11-03</lastmod>",
			"<loc>https://arkadic.com/companies/MSFT</loc><lastmod>2026-10-28</lastmod>",
		];

		const { xml } = buildFrom({ companies, screener });
		const result = [...xml.matchAll(/<url>(.*)<\/url>/g)].map(
			([, entry]) => entry,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give an address no date when the screener file has schema version 2", () => {
		const { companies, screener } = goldFiles([["0000320193", ["AAPL"], true]]);
		const { cik } = screener.columns;

		const expectedResult = false;

		const result = buildFrom({
			companies,
			screener: { schema_version: 2, columns: { cik } },
		}).xml.includes("lastmod");

		expect(result).toBe(expectedResult);
	});

	it.each(["active", "latest_filed"])(
		"should throw when a screener file of schema version 4 has no column %s",
		(column) => {
			const { companies, screener } = goldFiles([
				["0000320193", ["AAPL"], true],
			]);
			delete screener.columns[column];

			const expectedResult = `[InvalidCompanySitemap] The sitemap of the company pages is not valid, Reason: 'screener.json has no column ${column}'`;

			const result = () => buildFrom({ companies, screener });

			expect(result).toThrow(expectedResult);
		},
	);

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

		const result = buildFrom({ companies, screener }).count;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["no company", 0],
		["more companies than the protocol accepts", SITEMAP_URL_LIMIT + 1],
	])("should throw when the files give %s", (_, count) => {
		const { companies, screener } = goldFiles(rowsWithTicker(count));

		const expectedResult = `[InvalidCompanySitemap] The sitemap of the company pages is not valid, Reason: '${count} addresses, the file needs 1 to 50000'`;

		const result = () => buildFrom({ companies, screener });

		expect(result).toThrow(expectedResult);
	});
});
