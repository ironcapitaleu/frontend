import { describe, expect, it } from "vitest";

import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import appleIncomeQuarterly from "../../../test/fixtures/company/AAPL-income-quarterly.csv?raw";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { statementLayouts } from "../../../test/fixtures/company/gold-statement-layouts";
import { statementCsv, statementCsvName } from "./statementCsv";
import type { StatementTable } from "./statementTable";
import { statementTable } from "./statementTable";
import { presentNodes, statementColumns, statementTree } from "./statementTree";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);

/** A table of one period, with a line, a margin, and an amount per share. */
const SMALL_TABLE: StatementTable = {
	periods: ["FY2026"],
	rows: [
		{
			key: "NetIncome",
			label: "Net income",
			unit: "amount",
			values: [-1500000000],
		},
		{
			key: "netMargin",
			label: "Net margin",
			unit: "percent",
			values: [0.479],
		},
		{
			key: "EarningsPerShareDiluted",
			label: "Diluted EPS, split-adjusted",
			unit: "perShare",
			values: [null],
		},
	],
};

describe("statementCsv", () => {
	it("should equal the expected file when the table is the quarterly income statement of Apple", () => {
		const columns = statementColumns(apple, "income", "quarterly");
		const table = statementTable(
			presentNodes(
				statementTree("income", statementLayouts.industrial),
				columns,
			),
			columns,
		);

		const expectedResult = appleIncomeQuarterly;

		const result = statementCsv(table, "USD");

		expect(result).toBe(expectedResult);
	});

	it("should write the unit of each row, a plain minus, a percent, and an empty cell when the rows differ in unit", () => {
		const expectedResult = [
			"Line,Unit,FY2026",
			"Net income,EUR,-1500000000",
			"Net margin,percent,47.9",
			'"Diluted EPS, split-adjusted",EUR per share,',
			"",
		].join("\r\n");

		const result = statementCsv(SMALL_TABLE, "EUR");

		expect(result).toBe(expectedResult);
	});
});

describe("statementCsvName", () => {
	it("should join the ticker, the statement, and the view when the statement is the cash flow", () => {
		const expectedResult = "AAPL-cash-flow-quarterly.csv";

		const result = statementCsvName("AAPL", "cashFlow", "quarterly");

		expect(result).toBe(expectedResult);
	});
});
