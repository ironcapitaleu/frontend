import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import { type FundingLevel, fundingView } from "./fundingView";

/** The minimal company file with `lines` in its annual block, two fiscal years. */
function fileWithLines(lines: Record<string, (number | null)[]>) {
	const file = minimalCompanyFile();
	return parseCompanyFile({
		...file,
		financials: {
			...file.financials,
			annual: { ...file.financials.annual, lines },
		},
	});
}

/** A balance sheet of two fiscal years whose parts add up. */
const SHEET = {
	Liabilities: [100, 120],
	Equity: [50, -10],
	CurrentLiabilities: [40, 50],
	NonCurrentLiabilities: [60, 70],
	AccountsPayable: [10, 15],
	LongTermDebt: [45, 50],
	LongTermDebtIncludingCurrentMaturities: [50, 58],
	RetainedEarnings: [20, -30],
	AccumulatedOtherComprehensiveIncome: [-5, -2],
};

/** Returns the values of the part `key` of `level`. */
function partValues(
	lines: Record<string, (number | null)[]>,
	level: FundingLevel,
	key: string,
) {
	const part = fundingView(fileWithLines(lines), level).series.find(
		(series) => series.key === key,
	);
	return part?.points.map(({ value }) => value);
}

describe("fundingView", () => {
	it("should give the liabilities and the equity when the level is the total", () => {
		const expectedResult = [
			[100, 120],
			[50, -10],
		];

		const result = fundingView(fileWithLines(SHEET), "total").series.map(
			({ points }) => points.map(({ value }) => value),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should open the level of each side when the level is the total", () => {
		const expectedResult = ["liabilities", "equity"];

		const result = fundingView(fileWithLines(SHEET), "total").series.map(
			({ opens }) => opens,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should stack only the liabilities when the parts of equity can be negative", () => {
		const expectedResult = [false, true, false];

		const result = (["total", "liabilities", "equity"] as const).map(
			(level) => fundingView(fileWithLines(SHEET), level).stacks,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give the debt due within a year as the long-term debt with current maturities less the long-term debt when the level is the liabilities", () => {
		const expectedResult = [5, 8];

		const result = partValues(SHEET, "liabilities", "debtDueWithinAYear");

		expect(result).toEqual(expectedResult);
	});

	it("should give no debt due within a year when the long-term debt is missing", () => {
		const expectedResult = [null, null];

		const result = partValues(
			{ ...SHEET, LongTermDebt: [null, null] },
			"liabilities",
			"debtDueWithinAYear",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give the rest of the current liabilities when the level is the liabilities", () => {
		const expectedResult = [25, 27];

		const result = partValues(SHEET, "liabilities", "otherCurrent");

		expect(result).toEqual(expectedResult);
	});

	it("should count a missing part as zero when it takes the rest of a whole", () => {
		const expectedResult = [35, 42];

		const result = partValues(
			{ ...SHEET, AccountsPayable: [null, null] },
			"liabilities",
			"otherCurrent",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give no rest when the whole is missing", () => {
		const expectedResult = [null, 20];

		const result = partValues(
			{ ...SHEET, NonCurrentLiabilities: [null, 70] },
			"liabilities",
			"otherNonCurrent",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give the rest of the equity as the paid-in capital when the level is the equity", () => {
		const expectedResult = [35, 22];

		const result = partValues(SHEET, "equity", "paidInAndOther");

		expect(result).toEqual(expectedResult);
	});

	it("should give no total when a side is missing", () => {
		const expectedResult = [150, null];

		const result = fundingView(
			fileWithLines({ ...SHEET, Equity: [50, null] }),
			"total",
		).totals;

		expect(result).toEqual(expectedResult);
	});

	it("should name the fiscal years and the currency in the caption", () => {
		const file = fileWithLines(SHEET);
		const [first, last] = file.financials.annual.periods;

		const expectedResult = `${first?.label} to ${last?.label} · ${file.company.currency}`;

		const result = fundingView(file, "total").caption;

		expect(result).toEqual(expectedResult);
	});
});
