import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { SITEMAP_MEMBERS } from "../../pages/public/sitemap";
import { PROFILE_PATH } from "../account/paths";
import type { CompanyListing } from "../company/source";
import {
	companyAddress,
	companyHead,
	PRIVATE_PAGE_TITLES,
	PUBLIC_PAGE_TEXTS,
	pageHead,
} from "./pageHead";

const ALPHABET: CompanyListing = {
	cik: "0001652044",
	name: "ALPHABET INC.",
	tickers: ["GOOGL", "GOOG"],
};
const NO_TICKER: CompanyListing = {
	cik: "0000002034",
	name: "OLD MILL CORP",
	tickers: [],
};
const LISTINGS = [ALPHABET, NO_TICKER];

/** The path constants that `src/App.tsx` uses, by name. */
const PATH_CONSTANTS: Readonly<Record<string, string>> = { PROFILE_PATH };

/**
 * The fixed addresses of the route table in `src/App.tsx` that show a page. A
 * route that only redirects has no head of its own. A constant that
 * `PATH_CONSTANTS` lacks stays in the list as its name, so the test fails and
 * names it.
 */
function routePaths(): string[] {
	const source = readFileSync("src/App.tsx", "utf8");
	return [
		...source.matchAll(
			/<Route\s+path=(?:"([^"]+)"|\{(\w+)\})\s+element=\{\s*<(\w+)/g,
		),
	]
		.filter(([, , , element]) => element !== "Navigate")
		.map(([, path, name]) => path ?? PATH_CONSTANTS[name] ?? `{${name}}`)
		.filter((path) => path !== "*" && !path.startsWith("/companies/:symbol"));
}

describe("pageHead", () => {
	it("should have texts for exactly the pages of the sitemap when the paths are compared", () => {
		const expectedResult = SITEMAP_MEMBERS.map(({ path }) => path).sort();

		const result = Object.keys(PUBLIC_PAGE_TEXTS).sort();

		expect(result).toEqual(expectedResult);
	});

	it("should give every page its own title when the pages are compared", () => {
		const expectedResult = SITEMAP_MEMBERS.length;

		const result = new Set(
			Object.values(PUBLIC_PAGE_TEXTS).map(({ title }) => title),
		).size;

		expect(result).toBe(expectedResult);
	});

	it("should have a title for exactly the routes of the app when the paths come from the route table", () => {
		const expectedResult = routePaths().sort();

		const result = [
			...Object.keys(PUBLIC_PAGE_TEXTS),
			...Object.keys(PRIVATE_PAGE_TITLES),
		].sort();

		expect(result).toEqual(expectedResult);
	});

	it("should name the canonical origin when the path is the home page", () => {
		const expectedResult = "https://arkadic.com/";

		const result = pageHead("/").canonical;

		expect(result).toBe(expectedResult);
	});

	it.each(["/About/", "/%61bout"])(
		"should give the canonical path when the path is %s",
		(path) => {
			const expectedResult = "https://arkadic.com/about";

			const result = pageHead(path).canonical;

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		"/login",
		"/auth/confirm",
		PROFILE_PATH,
		"/no-such-page",
		"/constructor",
	])("should hide the page from search engines when the path is %s", (path) => {
		const expectedResult = false;

		const result = pageHead(path).indexable;

		expect(result).toBe(expectedResult);
	});
});

describe("companyAddress", () => {
	it("should return the symbol and the segment when the path names a tab", () => {
		const expectedResult = { symbol: "AAPL", segment: "financials" };

		const result = companyAddress("/companies/AAPL/financials");

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["/companies/%41APL", { symbol: "AAPL", segment: undefined }],
		["/companies/AAPL/%66inancials", { symbol: "AAPL", segment: "financials" }],
		["/companies/A%2FB", { symbol: "A/B", segment: undefined }],
		["/companies/%", { symbol: "%", segment: undefined }],
	])(
		"should read the address as the router does when the path is %s",
		(path, expectedAddress) => {
			const expectedResult = expectedAddress;

			const result = companyAddress(path);

			expect(result).toEqual(expectedResult);
		},
	);

	it.each(["/", "/companies", "/companies/AAPL/financials/more"])(
		"should return null when the path is %s",
		(path) => {
			const expectedResult = null;

			const result = companyAddress(path);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("companyHead", () => {
	it("should name the company, its first ticker, and the tab when the list holds the symbol", () => {
		const expectedResult = {
			title: "ALPHABET INC. (GOOGL) Dividends and Buybacks | Arkadic",
			description:
				"Dividends, share buybacks, and share count of ALPHABET INC. (GOOGL), from its filings with the SEC.",
			canonical: "https://arkadic.com/companies/GOOGL/returns",
			indexable: true,
		};

		const result = companyHead("GOOGL", "returns", LISTINGS);

		expect(result).toEqual(expectedResult);
	});

	it.each(["GOOGL", "GOOG", "goog", "0001652044"])(
		"should give one canonical address when the symbol is %s",
		(symbol) => {
			const expectedResult = "https://arkadic.com/companies/GOOGL";

			const result = companyHead(symbol, undefined, LISTINGS).canonical;

			expect(result).toBe(expectedResult);
		},
	);

	it("should name the CIK when the company has no ticker", () => {
		const expectedResult =
			"OLD MILL CORP (CIK 0000002034) SEC Filings | Arkadic";

		const result = companyHead("0000002034", "filings", LISTINGS).title;

		expect(result).toBe(expectedResult);
	});

	it("should not repeat the SEC filings when the tab lists the filings", () => {
		const expectedResult =
			"The SEC filings of ALPHABET INC. (GOOGL) that Arkadic reads.";

		const result = companyHead("GOOGL", "filings", LISTINGS).description;

		expect(result).toBe(expectedResult);
	});

	it("should name the last company when two companies list one ticker", () => {
		const other: CompanyListing = {
			cik: "0000000099",
			name: "OTHER CORP",
			tickers: ["GOOGL"],
		};

		const expectedResult =
			"OTHER CORP (GOOGL) Financials and SEC Filings | Arkadic";

		const result = companyHead("GOOGL", undefined, [...LISTINGS, other]).title;

		expect(result).toBe(expectedResult);
	});

	it("should name only the symbol when the list is not there", () => {
		const expectedResult = {
			title: "AAPL | Arkadic",
			description: null,
			canonical: null,
			indexable: true,
		};

		const result = companyHead("aapl", undefined, null);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["an unknown company", "NOPE123", undefined, "Company Not Found | Arkadic"],
		["an invalid symbol", "A$B", undefined, "Company Not Found | Arkadic"],
		["an unknown tab", "GOOGL", "nope", "Page Not Found | Arkadic"],
	])(
		"should hide the page from search engines when the address names %s",
		(_, symbol, segment, title) => {
			const expectedResult = {
				title,
				description: null,
				canonical: null,
				indexable: false,
			};

			const result = companyHead(symbol, segment, LISTINGS);

			expect(result).toEqual(expectedResult);
		},
	);
});
