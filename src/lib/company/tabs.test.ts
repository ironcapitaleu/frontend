import { describe, expect, it } from "vitest";

import { canonicalTab } from "./canonicalTab";
import { appleWithProducts } from "../../test/fixtures/company/apple-with-products";
import type { CompanyFile } from "./companyFile";
import {
	COMPANY_TABS,
	findTab,
	parsePeriodView,
	periodQuery,
	statementPage,
	tabPath,
} from "./tabs";

describe("findTab", () => {
	it("should return Overview when the URL has no tab segment", () => {
		const expectedResult = "overview";

		const result = findTab(undefined)?.key;

		expect(result).toBe(expectedResult);
	});

	it("should return the Shareholder returns tab when the segment is returns", () => {
		const expectedResult = "shareholderReturns";

		const result = findTab("returns")?.key;

		expect(result).toBe(expectedResult);
	});

	it("should return null when no tab has the segment", () => {
		const expectedResult = null;

		const result = findTab("news");

		expect(result).toBe(expectedResult);
	});

	it("should return Overview when the segment is overview", () => {
		const expectedResult = "overview";

		const result = findTab("overview")?.key;

		expect(result).toBe(expectedResult);
	});

	it("should return the Financials tab when the segment has capitals", () => {
		const expectedResult = "financials";

		const result = findTab("Financials")?.key;

		expect(result).toBe(expectedResult);
	});

	it.each(["valuation", "Relationships", "management"])(
		"should return Overview when the segment is %s, a tab that waits for data",
		(segment) => {
			const expectedResult = { key: "overview", segment: null };

			const tab = findTab(segment);
			const result = { key: tab?.key, segment: tab?.segment };

			expect(result).toEqual(expectedResult);
		},
	);
});

describe("statement pages", () => {
	it.each([
		["balance-sheet", "balance"],
		["Cash-Flow", "cashFlow"],
		["income-statement", undefined],
		["financials", undefined],
	])(
		"should open Financials at its statement when the segment is %s",
		(segment, statement) => {
			const expectedResult = { key: "financials", statement };

			const tab = findTab(segment);
			const result = { key: tab?.key, statement: tab?.statement };

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		["income", "/companies/AAPL/financials"],
		["balance", "/companies/AAPL/balance-sheet"],
		["cashFlow", "/companies/AAPL/cash-flow"],
	] as const)(
		"should have its own address when the statement is %s",
		(statement, expectedResult) => {
			const result = tabPath("AAPL", statementPage(statement));

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		["income-statement", "financials"],
		["balance-sheet", "balance-sheet"],
		["cash-flow", "cash-flow"],
		["segments", "segments"],
	])(
		"should give search engines one page when the segment is %s",
		(segment, expectedResult) => {
			const tab = findTab(segment) ?? COMPANY_TABS[0];

			const result = canonicalTab(tab, null).segment;

			expect(result).toBe(expectedResult);
		},
	);
});

/** The file of Apple cut to the segments of `axes`. */
function appleWith(axes: readonly string[]): CompanyFile {
	const file = appleWithProducts();
	return {
		...file,
		segments: {
			...file.segments,
			segments: file.segments.segments.filter(({ axis }) =>
				axes.includes(axis),
			),
		},
	};
}

describe("breakdown pages", () => {
	it.each([
		["segments/business", "business"],
		["Segments/Geographic", "geographic"],
		["segments/products", "product"],
		["segments", undefined],
	])(
		"should open Segments at its breakdown when the segment is %s",
		(segment, breakdown) => {
			const expectedResult = { key: "segments", breakdown };

			const tab = findTab(segment);
			const result = { key: tab?.key, breakdown: tab?.breakdown };

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		["segments/business", ["business", "product"], "segments"],
		["segments/products", ["business", "product"], "segments/products"],
		["segments/products", ["product"], "segments"],
		["segments/products", ["business"], "segments"],
		["segments/geographic", [], "segments"],
	])(
		"should give search engines one page when the segment is %s and the company reports %j",
		(segment, axes, expectedResult) => {
			const tab = findTab(segment) ?? COMPANY_TABS[0];

			const result = canonicalTab(tab, appleWith(axes)).segment;

			expect(result).toBe(expectedResult);
		},
	);
});

describe("COMPANY_TABS", () => {
	it("should list the six tabs with their segments and keys when compared with the URL table of DESIGN.md section 8", () => {
		const expectedResult = [
			{ segment: null, key: "overview" },
			{ segment: "financials", key: "financials" },
			{ segment: "segments", key: "segments" },
			{ segment: "returns", key: "shareholderReturns" },
			{ segment: "capital", key: "capitalStructure" },
			{ segment: "filings", key: "filings" },
		];

		const result = COMPANY_TABS.map((tab) => ({
			segment: tab.segment,
			key: findTab(tab.segment ?? undefined)?.key,
		}));

		expect(result).toEqual(expectedResult);
	});
});

describe("tabPath", () => {
	it("should return the symbol route when the tab is Overview", () => {
		const overview = COMPANY_TABS[0];

		const expectedResult = "/companies/MRDN";

		const result = tabPath("MRDN", overview);

		expect(result).toBe(expectedResult);
	});

	it("should add the quarterly view when the tab is Financials and the period is quarterly", () => {
		const financials = COMPANY_TABS[1];

		const expectedResult = "/companies/AAPL/financials?period=quarterly";

		const result = tabPath("AAPL", financials, "quarterly");

		expect(result).toBe(expectedResult);
	});

	it("should leave out the quarterly view when the tab has no period switch", () => {
		const segments = COMPANY_TABS[2];

		const expectedResult = "/companies/AAPL/segments";

		const result = tabPath("AAPL", segments, "quarterly");

		expect(result).toBe(expectedResult);
	});

	it("should end in the returns segment when the tab is Shareholder returns", () => {
		const returns = COMPANY_TABS[3];

		const expectedResult = "/companies/MRDN/returns";

		const result = tabPath("MRDN", returns);

		expect(result).toBe(expectedResult);
	});
});

describe("parsePeriodView", () => {
	it("should return quarterly when the query is period=quarterly", () => {
		const search = new URLSearchParams("period=quarterly");

		const expectedResult = "quarterly";

		const result = parsePeriodView(search);

		expect(result).toBe(expectedResult);
	});

	it("should return annual when the query names another period", () => {
		const search = new URLSearchParams("period=weekly");

		const expectedResult = "annual";

		const result = parsePeriodView(search);

		expect(result).toBe(expectedResult);
	});
});

describe("periodQuery", () => {
	it("should hold period=quarterly when the view is quarterly", () => {
		const expectedResult = { period: "quarterly" };

		const result = periodQuery("quarterly");

		expect(result).toEqual(expectedResult);
	});

	it("should be empty when the view is annual", () => {
		const expectedResult = {};

		const result = periodQuery("annual");

		expect(result).toEqual(expectedResult);
	});
});
