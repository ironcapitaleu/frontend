import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { statementChart } from "./statementChart";
import { STATEMENTS } from "./statementTable";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);

describe("statementChart", () => {
	it("should draw revenue, operating income, and net income when the statement is the income statement", () => {
		const expectedResult = ["Revenue", "Operating income", "Net income"];

		const result = statementChart(
			apple,
			"income",
			"annual",
			"Income statement",
		).data.series.map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should hold a value in the latest fiscal year for every series when the file reports each line", () => {
		const expectedResult = Array.from({ length: 9 }, () => true);

		const result = STATEMENTS.flatMap(({ key, label }) =>
			statementChart(apple, key, "annual", label).data.series.map(
				({ points }) => (points.at(-1)?.value ?? null) !== null,
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should draw the three series of DESIGN.md §8 when the statement is the cash flow", () => {
		const expectedResult = [
			"Operating cash flow",
			"Investing cash flow",
			"Financing cash flow",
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

	it("should show the latest 5 fiscal years when the screen is a phone", () => {
		const expectedResult = "FY2022 to FY2026 · USD";

		const result = statementChart(
			apple,
			"income",
			"annual",
			"Income statement",
			true,
		).caption;

		expect(result).toBe(expectedResult);
	});

	it("should show the latest 8 quarters when the screen is a phone", () => {
		const expectedResult = "Q1 FY2025 to Q4 FY2026 · USD";

		const result = statementChart(
			apple,
			"income",
			"quarterly",
			"Income statement",
			true,
		).caption;

		expect(result).toBe(expectedResult);
	});

	it("should write an amount with the symbol of the currency when the tooltip shows it", () => {
		const series = statementChart(apple, "income", "annual", "Income statement")
			.data.series[0];

		const expectedResult = "$416.2B";

		const result = series.format(416161000000);

		expect(result).toBe(expectedResult);
	});
});
