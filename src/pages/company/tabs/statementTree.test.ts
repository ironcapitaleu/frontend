import { describe, expect, it } from "vitest";

import type {
	CompanyFile,
	FinancialsBlock,
} from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import type { StatementKey } from "../../../lib/company/types";
import { goldCompanyFiles } from "../../../test/fixtures/company/gold-company-files";
import { statementLayouts } from "../../../test/fixtures/company/gold-statement-layouts";
import {
	jpmorganCompanyFile,
	travelersCompanyFile,
} from "../../../test/fixtures/company/template-company-files";
import {
	cellText,
	allNodes,
	defaultSpan,
	isDerived,
	layoutOf,
	OPEN_AT_START,
	parentKeys,
	presentNodes,
	shownRow,
	SPAN_OPTIONS,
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

const jpmorgan = parseCompanyFile(jpmorganCompanyFile);
const travelers = parseCompanyFile(travelersCompanyFile);

/** The rows of each statement for the template `industrial`. */
const INDUSTRIAL: Readonly<Record<StatementKey, readonly TreeNode[]>> = {
	income: statementTree("income", statementLayouts.industrial),
	balance: statementTree("balance", statementLayouts.industrial),
	cashFlow: statementTree("cashFlow", statementLayouts.industrial),
};

const BILLIONS = { label: "USD billions", divisor: 1e9 };

/** The rows of `statement` that Apple's annual columns show. */
function appleNodes(statement: StatementKey): TreeNode[] {
	return presentNodes(
		INDUSTRIAL[statement],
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
			"LiabilitiesAndEquity",
			"Liabilities",
			"CurrentLiabilities",
			"NonCurrentLiabilities",
			"Equity",
		];

		const result = visibleRows(
			appleNodes("balance"),
			new Set(OPEN_AT_START.balance),
		).map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should list only the top rows when no row is open", () => {
		const expectedResult = [
			"NetChangeInCash",
			"CashAndRestrictedCash",
			"freeCashFlow",
		];

		const result = visibleRows(appleNodes("cashFlow"), new Set()).map(
			({ key }) => key,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should indent a child one level below its total when the total is open", () => {
		const expectedResult = 2;

		const result = visibleRows(
			appleNodes("balance"),
			new Set(["Assets", "CurrentAssets"]),
		).find(({ key }) => key === "Inventory")?.depth;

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
		const expectedResult = ["SellingGeneralAdmin", "ResearchDevelopment"];

		const result = nodeOf(
			appleNodes("income"),
			"OperatingExpenses",
		).children.map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out a row when no column holds a value of it", () => {
		const expectedResult: TreeNode[] = [];

		const result = presentNodes(INDUSTRIAL.cashFlow, [columnOf({})]);

		expect(result).toEqual(expectedResult);
	});

	it("should keep a total and its lines when the total has no value but a line has one", () => {
		const expectedResult = ["OperatingExpenses", "ResearchDevelopment"];

		const result = visibleRows(
			presentNodes(INDUSTRIAL.income, [columnOf({ ResearchDevelopment: 10 })]),
			new Set(["OperatingExpenses"]),
		).map(({ key }) => key);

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

		const result = nodeOf(INDUSTRIAL.balance, "otherCurrentLiabilities").value(
			column.read,
		);

		expect(result).toBe(expectedResult);
	});

	it("should show a cost above zero when the line is a cost of the income statement", () => {
		const column = columnOf({ CostOfRevenue: 40 });
		const expectedResult = 40;

		const result = nodeOf(INDUSTRIAL.income, "CostOfRevenue").value(
			column.read,
		);

		expect(result).toBe(expectedResult);
	});

	it("should count missing repurchases and dividends as zero when the row is other financing", () => {
		const column = columnOf({ FinancingCashFlow: -50 });
		const expectedResult = -50;

		const result = nodeOf(INDUSTRIAL.cashFlow, "otherFinancingCashFlow").value(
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

		const result = nodeOf(INDUSTRIAL.cashFlow, "freeCashFlow").value(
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

	it("should read the latest quarter when a line of the cash flow states a moment", () => {
		const column = statementColumns(jpmorgan, "cashFlow", "annual")[0];

		const expectedResult = { label: "TTM", cash: 326_271_000_000 };

		const result = {
			label: column.label,
			cash: column.read("CashAndRestrictedCash"),
		};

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
			INDUSTRIAL.income,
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
			INDUSTRIAL.income,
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
			INDUSTRIAL.balance,
			new Set(["Assets", "CurrentAssets"]),
			"CashAndEquivalents",
		);

		expect(result).toBe(expectedResult);
	});

	it("should give the nearest row above when the row is closed", () => {
		const expectedResult = "CurrentAssets";

		const result = shownRow(
			INDUSTRIAL.balance,
			new Set(["Assets"]),
			"CashAndEquivalents",
		);

		expect(result).toBe(expectedResult);
	});

	it("should give no row when the key names no row", () => {
		const expectedResult = null;

		const result = shownRow(INDUSTRIAL.balance, new Set(), "Nothing");

		expect(result).toBe(expectedResult);
	});
});

/** The rows of `file` as card 2.1 opens them, in the newest fiscal year, in millions. */
function newestYear(file: CompanyFile, statement: StatementKey) {
	const columns = statementColumns(file, statement, "annual").filter(
		({ ttm }) => !ttm,
	);
	const layout = layoutOf(statementLayouts, file.company.template);
	return visibleRows(
		presentNodes(statementTree(statement, layout), columns),
		new Set(OPEN_AT_START[statement]),
	).map(({ label, depth, kind, value }) => {
		const amount = value(columns[0].read);
		const isAmount = kind !== "perShare" && amount !== null;
		return [depth, label, isAmount ? amount / 1e6 : amount];
	});
}

describe("statementTree", () => {
	it('should give an "Other …" row its total and each part with its sign when a part has parts of its own', () => {
		const layout = {
			...statementLayouts.industrial,
			income: [
				{
					kind: "concept" as const,
					label: "Total operating costs",
					concept: "OperatingExpenses",
					depth: 1,
					weight: 1 as const,
				},
				{
					kind: "other" as const,
					label: "Other operating income",
					concept: "OperatingIncome",
					depth: 1,
					weight: 1 as const,
					terms: [
						{
							concept: "GrossProfit",
							weight: 1 as const,
							start: true,
							children: [],
						},
						{
							concept: "OperatingExpenses",
							weight: -1 as const,
							start: false,
							children: [
								{
									concept: "ResearchDevelopment",
									weight: 1 as const,
									start: false,
									children: [],
								},
							],
						},
					],
				},
			],
		};

		const expectedResult = [
			["+", "Operating income", true, []],
			["−", "Gross profit", true, []],
			["+", "Total operating costs", false, []],
			["+", "Research development", false, ["OperatingExpenses"]],
		];

		const result = statementTree("income", layout)[1].rest?.map(
			({ operator, name, needed, insteadOf }) => [
				operator,
				name,
				needed,
				insteadOf,
			],
		);

		expect(result).toEqual(expectedResult);
	});

	it("should start with the interest income when the company is JPMorgan", () => {
		const expectedResult = [
			[2, "Interest income", 193_341],
			[2, "Interest expense", 97_898],
			[1, "Net interest income", 95_443],
			[1, "Noninterest income", 87_004],
			[0, "Net revenue", 182_447],
			[1, "Provision for credit losses", 14_212],
			[1, "Noninterest expense", 95_640],
			[0, "Income before tax", 72_595],
			[1, "Income tax", 15_547],
			[0, "Net income", 57_048],
			[1, "Attributable to the parent", 57_048],
			[1, "Other comprehensive income", 8_166],
			[0, "Comprehensive income", 65_214],
			[0, "Basic EPS, split-adjusted", 20.05],
			[0, "Diluted EPS, split-adjusted", 20.02],
		];

		const result = newestYear(jpmorgan, "income");

		expect(result).toEqual(expectedResult);
	});

	it("should put the premiums and the investment income above the revenue when the company is Travelers", () => {
		const expectedResult = [
			[1, "Premiums earned", 43_914],
			[1, "Net investment income", 3_959],
			[1, "Other revenue", 955],
			[0, "Total revenue", 48_828],
			[1, "Benefits, losses and expenses", 41_032],
		];

		const result = newestYear(travelers, "income").slice(0, 5);

		expect(result).toEqual(expectedResult);
	});

	it("should put the steps to the operating cash flow above it when the statement is the cash flow", () => {
		const expectedResult = [
			"Net change in cash",
			"Net income",
			"Depreciation and amortization",
			"Share-based compensation",
			"Working capital and other",
			"Operating cash flow",
			"Investing cash flow",
			"Financing cash flow",
			"Exchange rate effect",
			"Cash and restricted cash at the end",
			"Free cash flow",
		];

		const result = newestYear(apple, "cashFlow").map(([, label]) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should close the parts of an expense when the row stands under a total of the income statement", () => {
		const expectedResult = [
			"CompensationExpense",
			"OccupancyExpense",
			"otherNoninterestExpense",
		];

		const result = nodeOf(
			statementTree("income", statementLayouts.bank),
			"NoninterestExpense",
		).children.map(({ key }) => key);

		expect(result).toEqual(expectedResult);
	});

	it("should read a total as a subtotal when its parts stand above it", () => {
		const expectedResult = "subtotal";

		const result = nodeOf(
			statementTree("income", statementLayouts.bank),
			"NetInterestIncome",
		).kind;

		expect(result).toBe(expectedResult);
	});

	it("should use each key once when the tree holds the rows of any template", () => {
		const trees = Object.values(statementLayouts).flatMap((layout) => [
			statementTree("income", layout),
			statementTree("balance", layout),
			statementTree("cashFlow", layout),
		]);

		const expectedResult: string[] = [];

		const result = trees.flatMap((tree) => {
			const keys = allNodes(tree).map(({ key }) => key);
			return keys.filter((key, at) => keys.indexOf(key) !== at);
		});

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

			const result = allNodes(statementTree("income", statementLayouts.bank))
				.filter(({ kind }) => kind === "margin")
				.map(({ value }) => value((line) => lines[line] ?? null));

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		["industrial", ["grossMargin", "operatingMargin", "netMargin"]],
		["bank", ["pretaxMargin", "netMargin"]],
		["insurer", ["pretaxMargin", "netMargin"]],
	] as const)(
		"should hold the margins of its totals when the template is %s",
		(template, expectedResult) => {
			const result = allNodes(
				statementTree("income", statementLayouts[template]),
			)
				.filter(({ kind }) => kind === "margin")
				.map(({ key }) => key);

			expect(result).toEqual(expectedResult);
		},
	);
});

describe("layoutOf", () => {
	it.each([
		[null, statementLayouts.industrial],
		["insurer", statementLayouts.insurer],
	] as const)(
		"should return the layout of the company when the template is %s",
		(template, expectedResult) => {
			const result = layoutOf(statementLayouts, template);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("other rows", () => {
	/** "Other assets" of a company with current and non-current assets. */
	const otherAssets = nodeOf(INDUSTRIAL.balance, "otherAssets");

	it("should take out the children of a term when the term has no value", () => {
		const { read } = columnOf({
			Assets: 100,
			CashAndEquivalents: 20,
			Inventory: 10,
			NonCurrentAssets: 60,
			Goodwill: 40,
		});

		const expectedResult = 10;

		const result = otherAssets.value(read);

		expect(result).toBe(expectedResult);
	});

	it("should hold no value when the start of the step is missing", () => {
		const { read } = columnOf({ OperatingCashFlow: 100 });

		const expectedResult = null;

		const result = nodeOf(INDUSTRIAL.cashFlow, "otherOperatingCashFlow").value(
			read,
		);

		expect(result).toBe(expectedResult);
	});

	it("should add the outflows back when the row is other investing", () => {
		const { read } = columnOf({
			InvestingCashFlow: -50,
			CapitalExpenditures: 30,
			InvestmentProceeds: 5,
		});

		const expectedResult = -25;

		const result = nodeOf(INDUSTRIAL.cashFlow, "otherInvestingCashFlow").value(
			read,
		);

		expect(result).toBe(expectedResult);
	});

	it.each([
		["the term has a value", 30, false],
		["the child stands in for the term", null, true],
	])(
		"should tell whether a derived child counts when %s",
		(_condition, currentAssets, expectedResult) => {
			const column = {
				...columnOf({
					Assets: 100,
					CurrentAssets: currentAssets,
					Inventory: 10,
				}),
				derived: (line: string) => line === "Inventory",
			};

			const result = isDerived(otherAssets, column);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("signs", () => {
	it.each([
		["balance", "TreasuryStock"],
		["cashFlow", "CapitalExpenditures"],
	] as const)(
		"should show the %s row %s below zero when it reduces its total",
		(statement, line) => {
			const { read } = columnOf({ [line]: 7 });

			const expectedResult = -7;

			const result = nodeOf(INDUSTRIAL[statement], line).value(read);

			expect(result).toBe(expectedResult);
		},
	);
});
