import { describe, expect, it } from "vitest";

import { companyPath, MAX_MATCHES, matchCompanies, pageTicker } from "./search";
import type { CompanyListing } from "./source";

const apple: CompanyListing = {
	cik: "0000320193",
	name: "Apple Inc.",
	tickers: ["AAPL"],
};
const alphabet: CompanyListing = {
	cik: "0001652044",
	name: "Alphabet Inc.",
	tickers: ["GOOGL", "GOOG"],
};
const applied: CompanyListing = {
	cik: "0000006951",
	name: "APPLIED MATERIALS INC",
	tickers: ["AMAT"],
};
const aaplHoldings: CompanyListing = {
	cik: "0000000001",
	name: "Pineapple Holdings",
	tickers: ["AAPLX"],
};
const hamilton: CompanyListing = {
	cik: "0001433642",
	name: "Hamilton Lane INC",
	tickers: ["HLNE"],
};
const noTicker: CompanyListing = {
	cik: "0000000002",
	name: "Apple Hospitality Trust",
	tickers: [],
};

/** `count` made-up companies whose tickers all start with `A`. */
function manyListings(count: number): CompanyListing[] {
	return Array.from({ length: count }, (_, index) => ({
		cik: String(index + 1).padStart(10, "0"),
		name: `Company ${index + 1}`,
		tickers: [`A${index + 1}`],
	}));
}

function ciks(listings: readonly CompanyListing[]): string[] {
	return listings.map((listing) => listing.cik);
}

describe("matchCompanies", () => {
	it("should return no company when the query is blank", () => {
		const expectedResult: string[] = [];

		const result = ciks(matchCompanies([apple, alphabet], "   "));

		expect(result).toEqual(expectedResult);
	});

	it("should match a company by the start of its second ticker when the query is in lower case", () => {
		const expectedResult = [alphabet.cik];

		const result = ciks(matchCompanies([apple, alphabet], "goog"));

		expect(result).toEqual(expectedResult);
	});

	it("should match a company by a part of its name when the query is trimmed and in lower case", () => {
		const expectedResult = [applied.cik];

		const result = ciks(matchCompanies([apple, applied], "  materials "));

		expect(result).toEqual(expectedResult);
	});

	it("should list ticker matches before name matches when the query matches both", () => {
		const expectedResult = [applied.cik, hamilton.cik];

		const result = ciks(matchCompanies([hamilton, applied], "am"));

		expect(result).toEqual(expectedResult);
	});

	it("should list the exact ticker first when a longer ticker starts with the query too", () => {
		const expectedResult = [apple.cik, aaplHoldings.cik];

		const result = ciks(matchCompanies([aaplHoldings, apple], "aapl"));

		expect(result).toEqual(expectedResult);
	});

	it("should list a company once when its ticker and its name both match", () => {
		const expectedResult = [alphabet.cik];

		const result = ciks(
			matchCompanies([{ ...alphabet, name: "Google Holdings" }], "goo"),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should return no company when nothing matches", () => {
		const expectedResult: string[] = [];

		const result = ciks(matchCompanies([apple, alphabet], "zzz"));

		expect(result).toEqual(expectedResult);
	});

	it("should return at most eight companies when more match", () => {
		const expectedResult = MAX_MATCHES;

		const result = matchCompanies(manyListings(20), "a").length;

		expect(result).toBe(expectedResult);
	});

	it("should keep the order of the list among tickers of equal length when many match", () => {
		const expectedResult = ["A1", "A2", "A3"];

		const result = matchCompanies(manyListings(3), "a").map(
			(listing) => listing.tickers[0],
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("companyPath", () => {
	it("should open the page of the first ticker when the company has tickers", () => {
		const expectedResult = "/companies/GOOGL";

		const result = companyPath(alphabet);

		expect(result).toBe(expectedResult);
	});

	it("should open the page of the CIK when the company has no ticker", () => {
		const expectedResult = "/companies/0000000002";

		const result = companyPath(noTicker);

		expect(result).toBe(expectedResult);
	});

	it("should skip a ticker that Ticker.parse rejects when a later ticker is valid", () => {
		const expectedResult = "/companies/BRK.B";

		const result = companyPath({ ...apple, tickers: ["BRK/B", "brk.b"] });

		expect(result).toBe(expectedResult);
	});
});

describe("pageTicker", () => {
	it("should return null when no ticker of the company is valid", () => {
		const expectedResult = null;

		const result = pageTicker({ ...apple, tickers: ["BRK/B"] });

		expect(result).toBe(expectedResult);
	});
});
