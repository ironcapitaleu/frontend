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

		const expectedResult = "-2.0×";

		const result = tileOf(file, "Interest coverage")?.value;

		expect(result).toBe(expectedResult);
	});

	it("should say the interest expense is missing when the file has none", () => {
		const file = fileWith({ ...LINES, InterestExpense: [null, null] });

		const expectedResult = "No interest expense in the file";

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
});
