import { describe, expect, it } from "vitest";

import {
	countTestCompanies,
	countTestPages,
	pagesInSitemap,
	STATEMENT_TEST_CIKS,
} from "./statementTest.mjs";

const [TEST_CIK, SECOND_TEST_CIK] = STATEMENT_TEST_CIKS;
/** Apple is not in the test. */
const OTHER_CIK = "0000320193";

describe("STATEMENT_TEST_CIKS", () => {
	it("should hold 100 different companies when the list is read", () => {
		const expectedResult = 100;

		const result = STATEMENT_TEST_CIKS.size;

		expect(result).toBe(expectedResult);
	});

	it("should find no malformed CIK when each one needs ten digits", () => {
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

describe("countTestCompanies", () => {
	it("should leave out a company of the test when it has no statement page", () => {
		const pages = new Map([
			[TEST_CIK, [{ segment: "balance-sheet", statement: "balance" }]],
			[SECOND_TEST_CIK, [{ segment: "financials" }]],
		]);

		const expectedResult = 1;

		const result = countTestCompanies(pages);

		expect(result).toBe(expectedResult);
	});

	it("should leave out a company when it is not in the test", () => {
		const pages = new Map([
			[OTHER_CIK, [{ segment: "balance-sheet", statement: "balance" }]],
		]);

		const expectedResult = 0;

		const result = countTestCompanies(pages);

		expect(result).toBe(expectedResult);
	});
});

describe("countTestPages", () => {
	it("should count each statement page when the companies of the test differ in their pages", () => {
		const balance = { segment: "balance-sheet", statement: "balance" };
		const cash = { segment: "cash-flow", statement: "cash" };
		const pages = new Map([
			[TEST_CIK, [{ segment: "financials" }, balance, cash]],
			[SECOND_TEST_CIK, [balance]],
			[OTHER_CIK, [balance]],
		]);

		const expectedResult = 3;

		const result = countTestPages(pages);

		expect(result).toBe(expectedResult);
	});
});
