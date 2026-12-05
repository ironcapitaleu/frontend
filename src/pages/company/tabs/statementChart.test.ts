import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { statementChart } from "./statementChart";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);

describe("statementChart", () => {
	it("should draw the three series of DESIGN.md §8 when the statement is the cash flow", () => {
		const expectedResult = [
			"Operating cash flow",
			"Capital expenditures",
			"Free cash flow",
		];

		const result = statementChart(
			apple,
			"cashFlow",
			"annual",
			"Cash flow",
		).data.series.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should draw total assets, liabilities, and equity when the statement is the balance sheet", () => {
		const expectedResult = [
			"Total assets",
			"Total liabilities",
			"Total equity",
		];

		const result = statementChart(
			apple,
			"balance",
			"annual",
			"Balance sheet",
		).data.series.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should name the latest 20 quarters and the currency when the view is quarterly", () => {
		const expectedResult = {
			caption: "Q1 FY2022 to Q4 FY2026 · USD",
			periods: 20,
		};

		const chart = statementChart(
			apple,
			"income",
			"quarterly",
			"Income statement",
		);
		const result = {
			caption: chart.caption,
			periods: chart.data.periods.length,
		};

		expect(result).toEqual(expectedResult);
	});

	it("should name every fiscal year when the view is annual", () => {
		const expectedResult = "Income statement, FY2014 to FY2026";

		const result = statementChart(
			apple,
			"income",
			"annual",
			"Income statement",
		).label;

		expect(result).toBe(expectedResult);
	});

	it("should mark free cash flow as derived when its operating cash flow is a derived quarter", () => {
		const series = statementChart(apple, "cashFlow", "quarterly", "Cash flow")
			.data.series[2];

		const expectedResult = { value: 25859000000, derived: true };

		const result = series.points[series.points.length - 1];

		expect(result).toEqual(expectedResult);
	});

	it("should write an amount with the symbol of the currency when the tooltip shows it", () => {
		const series = statementChart(apple, "income", "annual", "Income statement")
			.data.series[0];

		const expectedResult = "$416.2B";

		const result = series.format(416161000000);

		expect(result).toBe(expectedResult);
	});
});
