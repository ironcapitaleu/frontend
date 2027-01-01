import { describe, expect, it } from "vitest";

import { pagesInSitemap, STATEMENT_TEST_CIKS } from "./statementTest.mjs";

const [TEST_CIK] = STATEMENT_TEST_CIKS;
/** Apple is not in the test. */
const OTHER_CIK = "0000320193";

describe("STATEMENT_TEST_CIKS", () => {
	it("should hold 100 companies when the test runs", () => {
		const expectedResult = 100;

		const result = STATEMENT_TEST_CIKS.size;

		expect(result).toBe(expectedResult);
	});

	it("should write each CIK with ten digits when the gold files do", () => {
		const expectedResult = [];

		const result = [...STATEMENT_TEST_CIKS].filter(
			(cik) => !/^\d{10}$/.test(cik),
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("pagesInSitemap", () => {
	it("should add the statements when the company is in the test", () => {
		const expectedResult = ["financials", "balance-sheet"];

		const result = pagesInSitemap(TEST_CIK, ["financials"], ["balance-sheet"]);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out the statements when the company is not in the test", () => {
		const expectedResult = ["financials"];

		const result = pagesInSitemap(OTHER_CIK, ["financials"], ["balance-sheet"]);

		expect(result).toEqual(expectedResult);
	});
});
