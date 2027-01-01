import { describe, expect, it } from "vitest";

import type { CompanyFile } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { statementLayouts } from "../../../test/fixtures/company/gold-statement-layouts";
import { minimalCompanyFile } from "../../../test/fixtures/company/minimal-company-file";
import type { StatementKey } from "../../../lib/company/types";
import { statementTable } from "./statementTable";
import {
	layoutOf,
	presentNodes,
	statementColumns,
	statementTree,
} from "./statementTree";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const microsoft = parseCompanyFile(goldCompanyFiles.MSFT);

/** The table of `statement`, built as the panel builds it. */
function tableOf(file: CompanyFile, statement: StatementKey, view: PeriodView) {
	const columns = statementColumns(file, statement, view);
	const layout = layoutOf(statementLayouts, file.company.template);
	return statementTable(
		presentNodes(statementTree(statement, layout), columns),
		columns,
	);
}

describe("statementTable", () => {
	it("should list every row of the table, open or not, when the statement is the income statement", () => {
		const expectedResult = [
			"Total revenue",
			"Cost of revenue",
			"Gross profit",
			"Gross margin",
			"Operating expenses",
			"Selling, general and administrative",
			"Research and development",
			"Operating income",
			"Operating margin",
			"Interest expense",
			"Other income",
			"Income before tax",
			"Income tax",
			"Net income",
			"Net margin",
			"Attributable to the parent",
			"Other comprehensive income",
			"Comprehensive income",
			"Basic EPS, split-adjusted",
			"Diluted EPS, split-adjusted",
		];

		const result = tableOf(apple, "income", "annual").rows.map(
			({ label }) => label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should read each row in its unit when the rows differ in unit", () => {
		const expectedResult = {
			Revenue: "amount",
			netMargin: "percent",
			EarningsPerShareDiluted: "perShare",
		};

		const result = Object.fromEntries(
			tableOf(apple, "income", "annual")
				.rows.filter(({ key }) => key in expectedResult)
				.map(({ key, unit }) => [key, unit]),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should end with the free cash flow when the statement is the cash flow", () => {
		const expectedResult = "freeCashFlow";

		const result = tableOf(apple, "cashFlow", "annual").rows.at(-1)?.key;

		expect(result).toBe(expectedResult);
	});

	it("should show an outflow below zero when the row is the capital expenditures", () => {
		const expectedResult = true;

		const row = tableOf(apple, "cashFlow", "annual").rows.find(
			({ key }) => key === "CapitalExpenditures",
		);
		const result = (row?.values[0] ?? 0) < 0;

		expect(result).toBe(expectedResult);
	});

	it("should put the newest quarter first when the view is quarterly", () => {
		const expectedResult = ["Q4 FY2026", "Q3 FY2026"];

		const result = tableOf(apple, "income", "quarterly").periods.slice(0, 2);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out the trailing twelve months when the columns hold them", () => {
		const expectedResult = "FY2026";

		const result = tableOf(microsoft, "income", "annual").periods[0];

		expect(result).toBe(expectedResult);
	});

	it("should leave out a row with no value in any period when the file lacks the line", () => {
		const file = parseCompanyFile(minimalCompanyFile());

		const expectedResult = ["Revenue"];

		const result = tableOf(file, "income", "annual").rows.map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should hold no row when the company has quarters and no fiscal year", () => {
		const { annual } = apple.financials;
		const file: CompanyFile = {
			...apple,
			financials: {
				...apple.financials,
				annual: { ...annual, periods: [], line: () => [] },
			},
		};

		const expectedResult: unknown[] = [];

		const result = tableOf(file, "balance", "annual").rows;

		expect(result).toEqual(expectedResult);
	});
});
