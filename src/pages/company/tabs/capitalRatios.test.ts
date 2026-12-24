import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import { capitalRatios } from "./capitalRatios";

/** Two fiscal years of the lines that every ratio reads. */
const LINES = {
	LongTermDebtIncludingCurrentMaturities: [40, 50],
	Equity: [100, 100],
	Liabilities: [60, 75],
	Assets: [150, 150],
	CashAndEquivalents: [10, 20],
	ShortTermInvestments: [5, 10],
	OperatingIncome: [100, 120],
	InterestExpense: [4, 4],
	CurrentAssets: [30, 30],
	CurrentLiabilities: [20, 24],
};

/**
 * The minimal company file with `lines` in its annual block, two fiscal
 * years, and the free cash flow `freeCashFlow`.
 */
function fileWith(
	lines: Record<string, (number | null)[]>,
	freeCashFlow: (number | null)[] = [5, 6],
) {
	const file = minimalCompanyFile();
	const { annual } = file.financials;
	return parseCompanyFile({
		...file,
		financials: {
			...file.financials,
			annual: {
				...annual,
				lines,
				metrics: { ...annual.metrics, free_cash_flow: freeCashFlow },
			},
		},
	});
}

/**
 * The minimal company file with `years` fiscal years, each debt and equity
 * line rising by one a year, and every other line and metric missing.
 */
function fileWithYears(years: number) {
	const file = minimalCompanyFile();
	const { annual } = file.financials;
	const empty = () => Array.from({ length: years }, () => null);
	return parseCompanyFile({
		...file,
		financials: {
			...file.financials,
			annual: {
				...annual,
				period_ends: Array.from(
					{ length: years },
					(_, year) => `${2018 + year}-01-25`,
				),
				lines: {
					LongTermDebtIncludingCurrentMaturities: Array.from(
						{ length: years },
						(_, year) => year + 1,
					),
					Equity: Array.from({ length: years }, () => 10),
				},
				metrics: Object.fromEntries(
					Object.keys(annual.metrics).map((key) => [key, empty()]),
				),
			},
		},
	});
}

/** The tile of `label` in the ratios of `file`. */
function tileOf(file: ReturnType<typeof fileWith>, label: string) {
	return capitalRatios(file).find((tile) => tile.label === label);
}

describe("capitalRatios", () => {
	it("should list the six ratios in order when the file has every line", () => {
		const file = fileWith(LINES);

		const expectedResult = [
			"Debt to equity",
			"Liabilities to assets",
			"Net debt",
			"Interest coverage",
			"Current ratio",
			"Debt over free cash flow",
		];

		const result = capitalRatios(file).map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should start each text with the name of its ratio when the file has every line", () => {
		const file = fileWith(LINES);

		const expectedResult: string[] = [];

		const result = capitalRatios(file)
			.filter(({ label, explainer }) => !explainer.startsWith(`${label} is `))
			.map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should divide the debt by the equity when both are tagged", () => {
		const file = fileWith(LINES);

		const expectedResult = "0.50×";

		const result = tileOf(file, "Debt to equity")?.value;

		expect(result).toBe(expectedResult);
	});

	it("should note the rise on the fiscal year before when the ratio grew", () => {
		const file = fileWith(LINES);

		const expectedResult = "▲ 0.10× on FY2025";

		const result = tileOf(file, "Debt to equity")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should note the same value when the ratio did not change", () => {
		const file = fileWith({ ...LINES, CurrentLiabilities: [20, 20] });

		const expectedResult = "Same as FY2025";

		const result = tileOf(file, "Current ratio")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should write the change of a percent in points when the liabilities grew", () => {
		const file = fileWith(LINES);

		const expectedResult = "▲ 10.0 pts on FY2025";

		const result = tileOf(file, "Liabilities to assets")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should take the cash and the short-term investments from the debt when the debt is larger", () => {
		const file = fileWith(LINES);

		const expectedResult = "$20.0";

		const result = tileOf(file, "Net debt")?.value;

		expect(result).toBe(expectedResult);
	});

	it("should name the net cash when the cash is larger than the debt", () => {
		const file = fileWith({
			...LINES,
			LongTermDebtIncludingCurrentMaturities: [40, 10],
		});

		const expectedResult = "Net cash $20.0";

		const result = tileOf(file, "Net debt")?.value;

		expect(result).toBe(expectedResult);
	});

	it("should keep a negative coverage when the operating income is a loss", () => {
		const file = fileWith({ ...LINES, OperatingIncome: [100, -8] });

		const expectedResult = "−2.0×";

		const result = tileOf(file, "Interest coverage")?.value;

		expect(result).toBe(expectedResult);
	});

	it("should name the interest expense when the latest fiscal year has none", () => {
		const file = fileWith({ ...LINES, InterestExpense: [4, null] });

		const expectedResult = "No interest expense for FY2026";

		const result = tileOf(file, "Interest coverage")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should write a dash when an input of the ratio is missing", () => {
		const file = fileWith({ ...LINES, InterestExpense: [null, null] });

		const expectedResult = "—";

		const result = tileOf(file, "Interest coverage")?.value;

		expect(result).toBe(expectedResult);
	});

	it("should divide the debt by the free cash flow in years when the flow is positive", () => {
		const file = fileWith(LINES);

		const expectedResult = "8.33 yrs";

		const result = tileOf(file, "Debt over free cash flow")?.value;

		expect(result).toBe(expectedResult);
	});

	it("should name the free cash flow when it is not above zero", () => {
		const file = fileWith(LINES, [5, -3]);

		const expectedResult = "Free cash flow is −$3.0";

		const result = tileOf(file, "Debt over free cash flow")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should give no value when the equity is negative", () => {
		const file = fileWith({ ...LINES, Equity: [100, -20] });

		const expectedResult = "—";

		const result = tileOf(file, "Debt to equity")?.value;

		expect(result).toBe(expectedResult);
	});

	it("should hold one bar per fiscal year oldest first when the file has two years", () => {
		const file = fileWith(LINES);

		const expectedResult = [1.5, 1.25];

		const result = tileOf(file, "Current ratio")?.history;

		expect(result).toEqual(expectedResult);
	});

	it("should leave the note empty when the fiscal year before has no value", () => {
		const file = fileWith({ ...LINES, CurrentAssets: [null, 30] });

		const expectedResult = "";

		const result = tileOf(file, "Current ratio")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should note the fall on the fiscal year before when the ratio shrank", () => {
		const file = fileWith({
			...LINES,
			LongTermDebtIncludingCurrentMaturities: [50, 40],
		});

		const expectedResult = "▼ 0.10× on FY2025";

		const result = tileOf(file, "Debt to equity")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should name the debt when the latest fiscal year has no debt", () => {
		const file = fileWith({
			...LINES,
			LongTermDebtIncludingCurrentMaturities: [40, null],
		});

		const expectedResult = "No debt for FY2026";

		const result = tileOf(file, "Debt to equity")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should name the debt over free cash flow when the latest fiscal year has no debt", () => {
		const file = fileWith({
			...LINES,
			LongTermDebtIncludingCurrentMaturities: [40, null],
		});

		const expectedResult = "No debt for FY2026";

		const result = tileOf(file, "Debt over free cash flow")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should name the operating income when the latest fiscal year has none", () => {
		const file = fileWith({ ...LINES, OperatingIncome: [100, null] });

		const expectedResult = "No operating income for FY2026";

		const result = tileOf(file, "Interest coverage")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should name the equity when the equity is negative", () => {
		const file = fileWith({ ...LINES, Equity: [100, -20] });

		const expectedResult = "Equity is −$20.0";

		const result = tileOf(file, "Debt to equity")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should give no net debt when the latest fiscal year has no cash", () => {
		const file = fileWith({
			...LINES,
			CashAndEquivalents: [10, null],
			ShortTermInvestments: [5, null],
		});

		const expectedResult = "No cash for FY2026";

		const result = tileOf(file, "Net debt")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should point the arrow down when the net cash shrank", () => {
		const file = fileWith({
			...LINES,
			LongTermDebtIncludingCurrentMaturities: [10, 10],
			CashAndEquivalents: [30, 15],
			ShortTermInvestments: [0, 0],
		});

		const expectedResult = "▼ $15.0 on FY2025";

		const result = tileOf(file, "Net debt")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should point the arrow up when the net cash grew", () => {
		const file = fileWith({
			...LINES,
			LongTermDebtIncludingCurrentMaturities: [10, 10],
			CashAndEquivalents: [20, 30],
			ShortTermInvestments: [0, 0],
		});

		const expectedResult = "▲ $10.0 on FY2025";

		const result = tileOf(file, "Net debt")?.note;

		expect(result).toBe(expectedResult);
	});

	it("should keep the bars of the last eight fiscal years when the file has nine", () => {
		const file = fileWithYears(9);

		const expectedResult = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

		const result = capitalRatios(file).find(
			({ label }) => label === "Debt to equity",
		)?.history;

		expect(result).toEqual(expectedResult);
	});

	it("should point the arrow up when net debt turned into net cash", () => {
		const file = fileWith({
			...LINES,
			LongTermDebtIncludingCurrentMaturities: [20, 10],
			CashAndEquivalents: [15, 20],
			ShortTermInvestments: [0, 0],
		});

		const expectedResult = "▲ $15.0 on FY2025";

		const result = tileOf(file, "Net debt")?.note;

		expect(result).toBe(expectedResult);
	});
});

describe("capitalRatios at a chosen fiscal year", () => {
	// Debt rises by one a year from 1, and equity stays at 10.
	it("should give the value of the chosen fiscal year when a year is given", () => {
		const file = fileWithYears(9);

		const expectedResult = "0.40×";

		const result = capitalRatios(file, 3).find(
			(tile) => tile.label === "Debt to equity",
		)?.value;

		expect(result).toBe(expectedResult);
	});

	it("should end the history at the chosen fiscal year when a year is given", () => {
		const file = fileWithYears(9);

		const expectedResult = [0.1, 0.2, 0.3, 0.4];

		const result = capitalRatios(file, 3).find(
			(tile) => tile.label === "Debt to equity",
		)?.history;

		expect(result).toEqual(expectedResult);
	});

	it("should name no year when the chosen fiscal year is past the file", () => {
		const file = fileWith(LINES);

		const expectedResult = "No debt for the chosen year";

		const result = capitalRatios(file, 5).find(
			(tile) => tile.label === "Debt to equity",
		)?.note;

		expect(result).toBe(expectedResult);
	});
});

describe("capitalRatios with odd inputs", () => {
	it("should count missing cash as zero when the file holds short-term investments", () => {
		const file = fileWith({
			...LINES,
			CashAndEquivalents: [null, null],
			ShortTermInvestments: [5, 10],
		});

		const expectedResult = 40;

		const result = capitalRatios(file).find((tile) => tile.label === "Net debt")
			?.history[1];

		expect(result).toBe(expectedResult);
	});

	it("should give no ratio when the debt is below zero", () => {
		const file = fileWith({
			...LINES,
			LongTermDebtIncludingCurrentMaturities: [-5, -5],
		});

		const expectedResult = "—";

		const result = tileOf(file, "Debt to equity")?.value;

		expect(result).toBe(expectedResult);
	});
});
