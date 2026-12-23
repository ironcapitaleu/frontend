import { describe, expect, it } from "vitest";

import type {
	CompanyFile,
	FinancialsBlock,
} from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { bankCompanyFile } from "../../../test/fixtures/company/bank-company-file";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import type { StatementKey } from "./statementTable";
import {
	cellText,
	defaultSpan,
	OPEN_AT_START,
	parentKeys,
	presentNodes,
	shownRow,
	SPAN_OPTIONS,
	STATEMENT_TREES,
	type StatementColumn,
	spanColumns,
	spokenCell,
	statementColumns,
	statementTree,
	type TreeNode,
	tableCaption,
	tableUnit,
	visibleRows,
} from "./statementTree";

const apple = parseCompanyFile(goldCompanyFiles.AAPL);
const microsoft = parseCompanyFile(goldCompanyFiles.MSFT);

const BILLIONS = { label: "USD billions", divisor: 1e9 };

/** The rows of `statement` that Apple's annual columns show. */
function appleNodes(statement: StatementKey): TreeNode[] {
	return presentNodes(
		STATEMENT_TREES[statement],
		statementColumns(apple, statement, "annual"),
	);
}

/** The row named `key` in `nodes`, at any depth. Throws when it is absent. */
function nodeOf(nodes: readonly TreeNode[], key: string): TreeNode {
	const walk = (list: readonly TreeNode[]): TreeNode[] =>
		list.flatMap((one) => [one, ...walk(one.children)]);
	const found = walk(nodes).find((one) => one.key === key);
	if (!found) throw new Error(`No row ${key}`);
	return found;
}

/** A column that reads `lines` and holds no derived quarter. */
function columnOf(lines: Record<string, number | null>): StatementColumn {
	return {
		key: "test",
		label: "FY2026",
		note: "Sep 2026",
		ttm: false,
		read: (line) => lines[line] ?? null,
		derived: () => false,
	};
}

/**
 * Microsoft's file with its quarters replaced by `revenue`, one value per
 * quarter, on Microsoft's latest quarters. Every other line holds 100.
 */
function withQuarters(revenue: readonly (number | null)[]): CompanyFile {
	const periods = microsoft.financials.quarterly.periods.slice(-revenue.length);
	const quarterly: FinancialsBlock = {
		periods,
		concepts: ["Revenue", "Assets"],
		line: (concept) =>
			concept === "Revenue" ? revenue : revenue.map(() => 100),
		derived: () => revenue.map(() => false),
		metrics: microsoft.financials.quarterly.metrics,
	};
	return {
		...microsoft,
		financials: { annual: microsoft.financials.annual, quarterly },
	};
}

describe("visibleRows", () => {
	it("should list the children of a row when the row is open", () => {
		const expectedResult = [
			"Assets",
			"CurrentAssets",
			"NonCurrentAssets",
			"Liabilities",
			"CurrentLiabilities",
			"NonCurrentLiabilities",
			"Equity",
		];

		const result = visibleRows(
			appleNodes("balance"),
			new Set(OPEN_AT_START.balance),
		).map(({ node }) => node.key);

		expect(result).toEqual(expectedResult);
	});

	it("should list only the top rows when no row is open", () => {
		const expectedResult = [
			"OperatingCashFlow",
			"InvestingCashFlow",
			"FinancingCashFlow",
			"NetChangeInCash",
			"freeCashFlow",
		];

		const result = visibleRows(appleNodes("cashFlow"), new Set()).map(
			({ node }) => node.key,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should indent a child one level below its total when the total is open", () => {
		const expectedResult = 2;

		const result = visibleRows(
			appleNodes("balance"),
			new Set(["Assets", "CurrentAssets"]),
		).find(({ node }) => node.key === "Inventory")?.depth;

		expect(result).toBe(expectedResult);
	});
});

describe("parentKeys", () => {
	it("should name every total with lines under it when the statement is the income statement", () => {
		const expectedResult = [
			"GrossProfit",
			"OperatingExpenses",
			"OperatingIncome",
			"NetIncome",
		];

		const result = parentKeys(appleNodes("income"));

		expect(result).toEqual(expectedResult);
	});
});

describe("presentNodes", () => {
	it("should leave out the other row when the parts add up to the total in every column", () => {
		const expectedResult = ["ResearchDevelopment", "SellingGeneralAdmin"];

		const result = nodeOf(
			appleNodes("income"),
			"OperatingExpenses",
		).children.map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out a row when no column holds a value of it", () => {
		const expectedResult: TreeNode[] = [];

		const result = presentNodes(STATEMENT_TREES.cashFlow, [columnOf({})]);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a total and its lines when the total has no value but a line has one", () => {
		const expectedResult = ["OperatingExpenses", "ResearchDevelopment"];

		const result = visibleRows(
			presentNodes(STATEMENT_TREES.income, [
				columnOf({ ResearchDevelopment: 10 }),
			]),
			new Set(["OperatingExpenses"]),
		).map(({ node }) => node.key);

		expect(result).toEqual(expectedResult);
	});

	it("should hold the rest of current assets in the other row when the parts leave a rest", () => {
		const column = statementColumns(apple, "balance", "annual")[0];
		const expectedResult = 58_777_000_000;

		const result = nodeOf(appleNodes("balance"), "otherCurrentAssets").value(
			column.read,
		);

		expect(result).toBe(expectedResult);
	});
});

describe("tree values", () => {
	it("should hold no value in the other row when the total is missing", () => {
		const column = columnOf({ CurrentLiabilities: null, AccountsPayable: 5 });
		const expectedResult = null;

		const result = nodeOf(
			STATEMENT_TREES.balance,
			"otherCurrentLiabilities",
		).value(column.read);

		expect(result).toBe(expectedResult);
	});

	it("should show a cost above zero when the line is a cost of the income statement", () => {
		const column = columnOf({ CostOfRevenue: 40 });
		const expectedResult = 40;

		const result = nodeOf(STATEMENT_TREES.income, "CostOfRevenue").value(
			column.read,
		);

		expect(result).toBe(expectedResult);
	});

	it("should count missing repurchases and dividends as zero when the row is other financing", () => {
		const column = columnOf({ FinancingCashFlow: -50 });
		const expectedResult = -50;

		const result = nodeOf(STATEMENT_TREES.cashFlow, "otherFinancing").value(
			column.read,
		);

		expect(result).toBe(expectedResult);
	});

	it("should subtract capital expenditures from operating cash flow when the row is free cash flow", () => {
		const column = columnOf({
			OperatingCashFlow: 100,
			CapitalExpenditures: 30,
		});
		const expectedResult = 70;

		const result = nodeOf(STATEMENT_TREES.cashFlow, "freeCashFlow").value(
			column.read,
		);

		expect(result).toBe(expectedResult);
	});
});

describe("statementColumns", () => {
	it("should open with TTM when the latest quarter ends after the latest fiscal year", () => {
		const expectedResult = "TTM";

		const result = statementColumns(microsoft, "income", "annual")[0].label;

		expect(result).toBe(expectedResult);
	});

	it("should sum the latest four quarters when the column is TTM", () => {
		const column = statementColumns(microsoft, "income", "annual")[0];
		const expectedResult = 346_445_000_000;

		const result = column.read("Revenue");

		expect(result).toBe(expectedResult);
	});

	it("should mark a TTM value derived when one of its quarters is derived", () => {
		const column = statementColumns(microsoft, "income", "annual")[0];
		const expectedResult = true;

		const result = column.derived("Revenue");

		expect(result).toBe(expectedResult);
	});

	it("should read the latest quarter when the statement is the balance sheet", () => {
		const column = statementColumns(microsoft, "balance", "annual")[0];
		const expectedResult = { label: "Latest", assets: 779_403_000_000 };

		const result = { label: column.label, assets: column.read("Assets") };

		expect(result).toEqual(expectedResult);
	});

	it("should open with the latest fiscal year when the latest quarter ends that year", () => {
		const expectedResult = "FY2026";

		const result = statementColumns(apple, "income", "annual")[0].label;

		expect(result).toBe(expectedResult);
	});

	it("should hold no TTM column when the view is quarterly", () => {
		const expectedResult = false;

		const result = statementColumns(microsoft, "income", "quarterly").some(
			({ ttm }) => ttm,
		);

		expect(result).toBe(expectedResult);
	});

	it("should hold no TTM value when one of the four quarters is missing", () => {
		const column = statementColumns(
			withQuarters([10, null, 30, 40]),
			"income",
			"annual",
		)[0];
		const expectedResult = null;

		const result = column.read("Revenue");

		expect(result).toBe(expectedResult);
	});

	it("should hold no TTM column when the file has fewer than four quarters", () => {
		const expectedResult = false;

		const result = statementColumns(
			withQuarters([30, 40]),
			"income",
			"annual",
		)[0].ttm;

		expect(result).toBe(expectedResult);
	});

	it("should hold no latest value when the latest quarter lacks the line", () => {
		const column = statementColumns(
			withQuarters([null]),
			"balance",
			"annual",
		)[0];
		const expectedResult = null;

		const result = column.read("Revenue");

		expect(result).toBe(expectedResult);
	});

	it("should mark no latest value as derived when the latest quarter is reported", () => {
		const column = statementColumns(withQuarters([40]), "balance", "annual")[0];
		const expectedResult = false;

		const result = column.derived("Assets");

		expect(result).toBe(expectedResult);
	});

	it("should open the balance sheet with the latest quarter when the file has one quarter", () => {
		const expectedResult = "Latest";

		const result = statementColumns(withQuarters([40]), "balance", "annual")[0]
			.label;

		expect(result).toBe(expectedResult);
	});
});

describe("spanColumns", () => {
	it("should keep TTM and the newest five years when the span is 5Y", () => {
		const columns = statementColumns(microsoft, "income", "annual");
		const expectedResult = [
			"TTM",
			"FY2026",
			"FY2025",
			"FY2024",
			"FY2023",
			"FY2022",
		];

		const result = spanColumns(columns, SPAN_OPTIONS.annual[1]).map(
			({ label }) => label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep every column when the span is All", () => {
		const columns = statementColumns(microsoft, "income", "annual");
		const expectedResult = columns.length;

		const result = spanColumns(columns, SPAN_OPTIONS.annual[3]).length;

		expect(result).toBe(expectedResult);
	});
});

describe("SPAN_OPTIONS", () => {
	it("should start the name of each span chip with its label when a view lists the chip", () => {
		const options = [...SPAN_OPTIONS.annual, ...SPAN_OPTIONS.quarterly];
		const expectedResult: string[] = [];

		const result = options
			.filter(({ label, name }) => !name.startsWith(label))
			.map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});
});

describe("defaultSpan", () => {
	it("should open with four quarters when the view is quarterly on a phone", () => {
		const expectedResult = "1Y";

		const result = defaultSpan("quarterly", true);

		expect(result).toBe(expectedResult);
	});

	it("should open with five years when the view is annual on a desktop", () => {
		const expectedResult = "5Y";

		const result = defaultSpan("annual", false);

		expect(result).toBe(expectedResult);
	});
});

describe("tableUnit", () => {
	it("should count in billions when the largest amount reaches a billion", () => {
		const expectedResult = BILLIONS;

		const result = tableUnit(
			appleNodes("income"),
			statementColumns(apple, "income", "annual"),
			"USD",
		);

		expect(result).toEqual(expectedResult);
	});

	it("should count in millions when the largest amount stays below a billion", () => {
		const expectedResult = { label: "EUR millions", divisor: 1e6 };

		const result = tableUnit(
			STATEMENT_TREES.income,
			[columnOf({ Revenue: 250_000_000 })],
			"EUR",
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("tableUnit when every amount is small", () => {
	it("should count in the smallest unit when no amount reaches a thousand", () => {
		const expectedResult = "USD thousands";

		const result = tableUnit(
			STATEMENT_TREES.income,
			[columnOf({ Revenue: 0 })],
			"USD",
		).label;

		expect(result).toBe(expectedResult);
	});
});

describe("spokenCell", () => {
	it("should say no value when the figure is missing", () => {
		const expectedResult = "no value";

		const result = spokenCell(null, false);

		expect(result).toBe(expectedResult);
	});

	it("should say minus when the figure stands in parentheses", () => {
		const expectedResult = "minus 245.2";

		const result = spokenCell("(245.2)", false);

		expect(result).toBe(expectedResult);
	});

	it("should end in derived when the figure rests on a derived quarter", () => {
		const expectedResult = "12.3, derived";

		const result = spokenCell("12.3", true);

		expect(result).toBe(expectedResult);
	});

	it("should say minus and keep the percent when a margin is below zero", () => {
		const expectedResult = "minus 5.2%";

		const result = spokenCell("(5.2%)", false);

		expect(result).toBe(expectedResult);
	});
});

describe("cellText", () => {
	it("should write zero without parentheses when a small outflow rounds to zero", () => {
		const expectedResult = "0.0";

		const result = cellText("line", -40_000_000, BILLIONS);

		expect(result).toBe(expectedResult);
	});

	it("should write an amount in the unit in parentheses when the amount is below zero", () => {
		const expectedResult = "(245.2)";

		const result = cellText("line", -245_232_000_000, BILLIONS);

		expect(result).toBe(expectedResult);
	});

	it("should write a percent when the row is a margin", () => {
		const expectedResult = "48.8%";

		const result = cellText("margin", 0.487_855_9, BILLIONS);

		expect(result).toBe(expectedResult);
	});

	it("should write a percent in parentheses when a margin is below zero", () => {
		const expectedResult = "(3.5%)";

		const result = cellText("margin", -0.035, BILLIONS);

		expect(result).toBe(expectedResult);
	});

	it("should write two decimals when the row is an amount per share", () => {
		const expectedResult = "8.98";

		const result = cellText("perShare", 8.98, BILLIONS);

		expect(result).toBe(expectedResult);
	});
});

describe("tableCaption", () => {
	it("should name only the trailing twelve months when no fiscal year is shown", () => {
		const columns = statementColumns(microsoft, "income", "annual").slice(0, 1);
		const expectedResult = "Trailing twelve months · USD billions";

		const result = tableCaption(columns, "income", BILLIONS);

		expect(result).toBe(expectedResult);
	});

	it("should name the trailing twelve months last when the columns end with TTM", () => {
		const columns = spanColumns(
			statementColumns(microsoft, "income", "annual"),
			SPAN_OPTIONS.annual[1],
		);
		const expectedResult =
			"FY2022 to FY2026, then trailing twelve months · USD billions";

		const result = tableCaption(columns, "income", BILLIONS);

		expect(result).toBe(expectedResult);
	});

	it("should name only the trailing twelve months when TTM is the only column", () => {
		const columns = statementColumns(microsoft, "income", "annual").filter(
			({ ttm }) => ttm,
		);
		const expectedResult = "Trailing twelve months · USD billions";

		const result = tableCaption(columns, "income", BILLIONS);

		expect(result).toBe(expectedResult);
	});

	it("should name the latest quarter last when the balance sheet ends with it", () => {
		const columns = spanColumns(
			statementColumns(microsoft, "balance", "annual"),
			SPAN_OPTIONS.annual[0],
		);
		const expectedResult =
			"FY2024 to FY2026, then latest quarter · USD billions";

		const result = tableCaption(columns, "balance", BILLIONS);

		expect(result).toBe(expectedResult);
	});

	it("should name one fiscal year when the table shows one year", () => {
		const columns = [columnOf({})];
		const expectedResult = "FY2026 · USD billions";

		const result = tableCaption(columns, "income", BILLIONS);

		expect(result).toBe(expectedResult);
	});

	it("should name only the unit when the table shows no column", () => {
		const expectedResult = "USD billions";

		const result = tableCaption([], "income", BILLIONS);

		expect(result).toBe(expectedResult);
	});
});

describe("shownRow", () => {
	it("should give the row itself when it shows", () => {
		const expectedResult = "CashAndEquivalents";

		const result = shownRow(
			STATEMENT_TREES.balance,
			new Set(["Assets", "CurrentAssets"]),
			"CashAndEquivalents",
		);

		expect(result).toBe(expectedResult);
	});

	it("should give the nearest row above when the row is closed", () => {
		const expectedResult = "CurrentAssets";

		const result = shownRow(
			STATEMENT_TREES.balance,
			new Set(["Assets"]),
			"CashAndEquivalents",
		);

		expect(result).toBe(expectedResult);
	});

	it("should give no row when the key names no row", () => {
		const expectedResult = null;

		const result = shownRow(STATEMENT_TREES.balance, new Set(), "Nothing");

		expect(result).toBe(expectedResult);
	});
});

describe("statementTree", () => {
	it("should show the income before tax in place of other income when the company is a bank", () => {
		const bank = parseCompanyFile(bankCompanyFile());
		const columns = statementColumns(bank, "income", "annual");

		const expectedResult = [
			"Revenue",
			"GrossProfit",
			"PretaxIncome",
			"pretaxMargin",
			"IncomeTaxExpense",
			"NetIncome",
			"netMargin",
			"EarningsPerShareDiluted",
		];

		const result = presentNodes(statementTree("income", "bank"), columns)
			.flatMap((node) => [node, ...node.children])
			.map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it.each([0, -10])(
		"should return no margin when the revenue is %d",
		(revenue) => {
			const lines: Readonly<Record<string, number>> = {
				Revenue: revenue,
				PretaxIncome: -5,
				NetIncome: -4,
			};

			const expectedResult = [null, null];

			const result = statementTree("income", "bank")
				.flatMap((node) => [node, ...node.children])
				.filter(({ kind }) => kind === "margin")
				.map(({ value }) => value((line) => lines[line] ?? null));

			expect(result).toEqual(expectedResult);
		},
	);

	it("should hold the pretax margin and the net margin alone when the company is a bank", () => {
		const expectedResult = ["pretaxMargin", "netMargin"];

		const result = statementTree("income", "bank")
			.flatMap((node) => [node, ...node.children])
			.filter(({ kind }) => kind === "margin")
			.map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it.each([
		"industrial",
		"insurer",
		"broker_dealer",
		"real_estate",
		null,
	] as const)(
		"should return the rows of every company when the template is %s",
		(template) => {
			const expectedResult = STATEMENT_TREES.income;

			const result = statementTree("income", template);

			expect(result).toBe(expectedResult);
		},
	);
});
