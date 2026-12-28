import { describe, expect, it } from "vitest";

import { parseCompanyListings } from "../../src/lib/company/fileCompanySource.ts";
import { shardOf } from "../../src/lib/head/server/listingShard.ts";
import { buildListingShards } from "./listingShards.mjs";

const COMPANIES = {
	schema_version: 2,
	columns: {
		cik: ["0001652044", "0000034088"],
		name: ["Alphabet Inc. /DE/", "EXXON MOBIL CORP"],
		tickers: [["googl", "GOOG"], []],
	},
};

/** Reads the listing of `symbol` as the function does. */
function find(companies, symbol) {
	return buildListingShards(companies)[shardOf(symbol)][symbol];
}

describe("buildListingShards", () => {
	it.each([
		["a later ticker", "GOOG", 0],
		["a ticker in lower case in the file", "GOOGL", 0],
		["the CIK of a company without a ticker", "0000034088", 1],
	])(
		"should hold the listing of the app when the symbol is %s",
		(_, symbol, index) => {
			const expectedResult = parseCompanyListings(COMPANIES)[index];

			const result = find(COMPANIES, symbol);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should keep the last company when two companies list one ticker", () => {
		const companies = {
			columns: { ...COMPANIES.columns, tickers: [["SAME"], ["SAME"]] },
		};

		const expectedResult = "0000034088";

		const result = find(companies, "SAME").cik;

		expect(result).toBe(expectedResult);
	});
});
