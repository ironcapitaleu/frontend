import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import {
	longTermDebtCard,
	maturityLadderCard,
	noLadderLine,
} from "./capitalStructureCards";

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

/** The minimal company file with no fiscal year in its annual block. */
function fileWithNoFiscalYear() {
	const file = minimalCompanyFile();
	return parseCompanyFile({
		...file,
		financials: {
			...file.financials,
			annual: {
				...file.financials.annual,
				period_ends: [],
				lines: {},
				metrics: Object.fromEntries(
					Object.keys(file.financials.annual.metrics).map((key) => [key, []]),
				),
			},
		},
	});
}

/** A ladder whose latest fiscal year has every bucket but year four. */
const LADDER = {
	DebtDueInYearOne: [1, 10],
	DebtDueInYearTwo: [2, 20],
	DebtDueInYearThree: [3, 30],
	DebtDueInYearFour: [4, null],
	DebtDueInYearFive: [5, 50],
	DebtDueAfterYearFive: [6, 60],
};

describe("maturityLadderCard", () => {
	it("should return the buckets of the latest fiscal year nearest first when the file has a ladder", () => {
		const file = fileWithLines(LADDER);

		const expectedResult = [10, 20, 30, null, 50, 60];

		const result = maturityLadderCard(file)?.data.series[0].points.map(
			({ value }) => value,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should date each bucket after the one before when the file has a ladder", () => {
		const file = fileWithLines(LADDER);

		const expectedResult = [
			"2027-01-25",
			"2028-01-25",
			"2029-01-25",
			"2030-01-25",
			"2031-01-25",
			"9999-12-31",
		];

		const result = maturityLadderCard(file)?.data.periods.map(({ end }) => end);

		expect(result).toEqual(expectedResult);
	});

	it("should name the fiscal year end and the currency in the caption when the file has a ladder", () => {
		const file = fileWithLines(LADDER);

		const expectedResult = "At the end of FY2026, on 2026-01-25 · USD";

		const result = maturityLadderCard(file)?.caption;

		expect(result).toBe(expectedResult);
	});

	it("should return null when the latest fiscal year has no bucket", () => {
		const file = fileWithLines({
			DebtDueInYearOne: [1, null],
			DebtDueAfterYearFive: [6, null],
		});

		const expectedResult = null;

		const result = maturityLadderCard(file);

		expect(result).toBe(expectedResult);
	});

	it("should return null when the file has no fiscal year", () => {
		const file = fileWithNoFiscalYear();

		const expectedResult = null;

		const result = maturityLadderCard(file);

		expect(result).toBe(expectedResult);
	});

	it("should write the amounts in the currency of the file when the file has a ladder", () => {
		const file = fileWithLines({ DebtDueInYearOne: [null, 9_943_000_000] });

		const expectedResult = "$9.9B";

		const result =
			maturityLadderCard(file)?.data.series[0].format(9_943_000_000);

		expect(result).toBe(expectedResult);
	});
});

describe("noLadderLine", () => {
	it("should name the latest fiscal year when the file has fiscal years", () => {
		const file = fileWithLines({});

		const expectedResult =
			"The company tagged no debt maturities at the end of FY2026.";

		const result = noLadderLine(file);

		expect(result).toBe(expectedResult);
	});
	it("should say that the file holds no fiscal year when the file has no fiscal year", () => {
		const file = fileWithNoFiscalYear();

		const expectedResult = "The company file holds no fiscal year.";

		const result = noLadderLine(file);

		expect(result).toBe(expectedResult);
	});
});

describe("longTermDebtCard", () => {
	it("should return the long-term debt with current maturities of each fiscal year when the file has the line", () => {
		const file = fileWithLines({
			LongTermDebtIncludingCurrentMaturities: [null, 70],
			LongTermDebt: [40, 60],
		});

		const expectedResult = [null, 70];

		const result = longTermDebtCard(file).data.series[0].points.map(
			({ value }) => value,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should name the fiscal years and the currency in the caption when the file has fiscal years", () => {
		const file = fileWithLines({});

		const expectedResult = "At each fiscal year end, FY2025 to FY2026 · USD";

		const result = longTermDebtCard(file).caption;

		expect(result).toBe(expectedResult);
	});
});
