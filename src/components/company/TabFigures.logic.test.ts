import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "@/lib/company/parseCompanyFile";
import type { TabKey } from "@/lib/company/types";
import { goldCompanyFiles } from "@/test/fixtures/company/gold-company-files";
import { minimalCompanyFile } from "@/test/fixtures/company/minimal-company-file";
import { SAMPLE_YEARS, tabFiguresOf } from "./TabFigures.logic";

const APPLE = parseCompanyFile(goldCompanyFiles.AAPL);

/** The first row of the table of `tab` for `file`: its name and its last value. */
function firstRowOf(tab: TabKey, file = APPLE) {
	const row = tabFiguresOf(file, tab)?.rows[0];
	return [row?.name, row?.values.at(-1)];
}

describe("tabFiguresOf", () => {
	it.each([
		["financials", ["Revenue", "$478.8B"]],
		["segments", ["Americas", "$198.1B"]],
		["shareholderReturns", ["Dividends paid", "$15.7B"]],
		["capitalStructure", ["Long-term debt", "$68.2B"]],
	] as const)(
		"should start with the main line of the tab when the tab is %s",
		(tab, expectedResult) => {
			const result = firstRowOf(tab);

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		"financials",
		"segments",
		"shareholderReturns",
		"capitalStructure",
	] as const)(
		"should show the last five fiscal years and no more when %s has a longer history",
		(tab) => {
			const expectedResult = ["FY2022", "FY2023", "FY2024", "FY2025", "FY2026"];

			const result = tabFiguresOf(APPLE, tab)?.years.map(({ label }) => label);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should give each row one value per fiscal year when the history is longer", () => {
		const expectedResult = [SAMPLE_YEARS];

		const lengths = tabFiguresOf(APPLE, "financials")?.rows.map(
			({ values }) => values.length,
		);
		const result = [...new Set(lengths)];

		expect(result).toEqual(expectedResult);
	});

	it.each(["overview", "filings"] as const)(
		"should return null when the tab is %s",
		(tab) => {
			const expectedResult = null;

			const result = tabFiguresOf(APPLE, tab);

			expect(result).toBe(expectedResult);
		},
	);

	it("should return null when the company reports no segment", () => {
		const file = {
			...APPLE,
			segments: { ...APPLE.segments, segments: [] },
		};

		const expectedResult = null;

		const result = tabFiguresOf(file, "segments");

		expect(result).toBe(expectedResult);
	});

	it("should leave a line out when it has no value in these years", () => {
		const expectedResult = ["Revenue", "Free cash flow"];

		const result = tabFiguresOf(
			parseCompanyFile(minimalCompanyFile()),
			"financials",
		)?.rows.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should print a dash when one of the years has no value", () => {
		const expectedResult = "—";

		const result = tabFiguresOf(
			parseCompanyFile(goldCompanyFiles.GOOGL),
			"shareholderReturns",
		)?.rows[0].values[0];

		expect(result).toBe(expectedResult);
	});
});
