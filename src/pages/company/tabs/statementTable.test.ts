import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { bankCompanyFile } from "../../../test/fixtures/company/bank-company-file";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import {
	cellFormat,
	type StatementCell,
	statementTable,
} from "./statementTable";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);

/** The cell of `key` in the newest period of `table`. */
function newestCell(
	table: ReturnType<typeof statementTable>,
	key: string,
): StatementCell | undefined {
	return table.rows.find((row) => row.key === key)?.cells[0];
}

describe("statementTable", () => {
	it("should list the rows of DESIGN.md §8 in order when the statement is the income statement", () => {
		const expectedResult = [
			"Revenue",
			"Cost of revenue",
			"Gross profit",
			"Gross margin",
			"Research and development",
			"Selling, general and administrative",
			"Operating income",
			"Operating margin",
			"Income before tax",
			"Income tax",
			"Net income",
			"Net margin",
			"Basic EPS, split-adjusted",
			"Diluted EPS, split-adjusted",
		];

		const result = statementTable(apple, "income", "annual").rows.map(
			({ label }) => label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should mark only the margin rows when the statement is the income statement", () => {
		const expectedResult = ["grossMargin", "operatingMargin", "netMargin"];

		const result = statementTable(apple, "income", "annual")
			.rows.filter(({ margin }) => margin)
			.map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should list free cash flow after capital expenditures when the statement is the cash flow", () => {
		const expectedResult = ["CapitalExpenditures", "freeCashFlow"];

		const keys = statementTable(apple, "cashFlow", "annual").rows.map(
			({ key }) => key,
		);
		const result = keys.slice(4, 6);

		expect(result).toEqual(expectedResult);
	});

	it("should put the newest quarter first when the view is quarterly", () => {
		const expectedResult = ["Q4 FY2026", "Q3 FY2026"];

		const result = statementTable(apple, "income", "quarterly")
			.periods.slice(0, 2)
			.map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should name every period and the order when the view is quarterly", () => {
		const expectedResult = "Q2 FY2014 to Q4 FY2026 · newest first";

		const result = statementTable(apple, "income", "quarterly").caption;

		expect(result).toBe(expectedResult);
	});

	it("should mark the revenue as derived when the quarter is a derived fourth quarter", () => {
		const table = statementTable(apple, "income", "quarterly");

		const expectedResult = { value: 114477000000, derived: true };

		const result = newestCell(table, "Revenue");

		expect(result).toEqual(expectedResult);
	});

	it("should mark the net margin as derived when its revenue is a derived quarter", () => {
		const table = statementTable(apple, "income", "quarterly");

		const expectedResult = true;

		const result = newestCell(table, "netMargin")?.derived;

		expect(result).toBe(expectedResult);
	});

	it("should give a missing cell that is not derived when a derived quarter has no value per share", () => {
		const table = statementTable(apple, "income", "quarterly");

		const expectedResult = { value: null, derived: false };

		const result = newestCell(table, "EarningsPerShareDiluted");

		expect(result).toEqual(expectedResult);
	});

	it("should hold no derived cell when the view is annual", () => {
		const expectedResult = false;

		const result = statementTable(apple, "income", "annual").hasDerived;

		expect(result).toBe(expectedResult);
	});

	it("should leave out a row with no value in any period when the file lacks the line", () => {
		const file = parseCompanyFile(minimalCompanyFile());

		const expectedResult = [
			"Revenue",
			"grossMargin",
			"operatingMargin",
			"netMargin",
		];

		const result = statementTable(file, "income", "annual").rows.map(
			({ key }) => key,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give no caption when the view has no period", () => {
		const raw = minimalCompanyFile();
		const file = parseCompanyFile({
			...raw,
			financials: {
				...raw.financials,
				quarterly: {
					period_ends: [],
					lines: {},
					derived: {},
					metrics: Object.fromEntries(
						Object.keys(raw.financials.annual.metrics).map((key) => [key, []]),
					),
				},
			},
		});

		const expectedResult = "";

		const result = statementTable(file, "income", "quarterly").caption;

		expect(result).toBe(expectedResult);
	});
});

describe("cellFormat", () => {
	it("should write each unit in its form when the currency is the dollar", () => {
		const format = cellFormat("USD");

		const expectedResult = ["$114.5B", "−$34.8B", "$2.02", "−$0.40", "47.9%"];

		const result = [
			format("amount", 114477000000),
			format("amount", -34800000000),
			format("perShare", 2.02),
			format("perShare", -0.4),
			format("percent", 0.4789),
		];

		expect(result).toEqual(expectedResult);
	});

	it("should write the symbol of the currency when the currency is the euro", () => {
		const expectedResult = "€750.0M";

		const result = cellFormat("EUR")("amount", 750000000);

		expect(result).toBe(expectedResult);
	});
});

describe("statementTable of a bank", () => {
	it("should hold the pretax margin and the net margin only when the statement is the income statement", () => {
		const bank = parseCompanyFile(bankCompanyFile());

		const expectedResult = ["pretaxMargin", "netMargin"];

		const result = statementTable(bank, "income", "annual")
			.rows.filter(({ margin }) => margin)
			.map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});
});
