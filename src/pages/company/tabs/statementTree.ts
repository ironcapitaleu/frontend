import type {
	CompanyFile,
	FinancialsBlock,
	FiscalPeriod,
	IndustryTemplate,
} from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import type { Nullable } from "../../../lib/company/types";
import type { StatementKey } from "./statementTable";

/** Reads the value of a line in one column, or `null` when the column lacks it. */
type LineReader = (line: string) => Nullable<number>;

/**
 * How a row reads: a line, a subtotal, a key total, a margin under the line
 * it divides, an amount per share, or free cash flow.
 */
export type TreeRowKind =
	"line" | "subtotal" | "key" | "margin" | "perShare" | "freeCashFlow";

/** One row of a statement tree and the rows it rolls up. */
export interface TreeNode {
	readonly key: string;
	readonly label: string;
	readonly kind: TreeRowKind;
	/** `true` for an "Other …" row, which holds the rest of its total. */
	readonly other: boolean;
	/** The lines that the value reads. A derived line makes the value derived. */
	readonly reads: readonly string[];
	readonly value: (read: LineReader) => Nullable<number>;
	readonly children: readonly TreeNode[];
}

/** One column of the table: TTM, a fiscal year, or a quarter. */
export interface StatementColumn {
	readonly key: string;
	readonly label: string;
	/** The date or quarter that the column ends on, such as `Sep 2026`. */
	readonly note: string;
	/** `true` for the trailing twelve months, or the latest quarter of a balance sheet. */
	readonly ttm: boolean;
	readonly read: LineReader;
	readonly derived: (line: string) => boolean;
}

/** A choice of the span chips: a label and a count of periods, or `null` for all. */
export interface SpanOption {
	readonly label: string;
	/**
	 * The name that a screen reader reads. It starts with the label, so a voice
	 * control user can say the label, such as `3Y, 12 quarters`.
	 */
	readonly name: string;
	readonly count: Nullable<number>;
}

/** The span chips of each view, shortest first. */
export const SPAN_OPTIONS: Readonly<Record<PeriodView, readonly SpanOption[]>> =
	{
		annual: [
			{ label: "3Y", name: "3Y, 3 years", count: 3 },
			{ label: "5Y", name: "5Y, 5 years", count: 5 },
			{ label: "10Y", name: "10Y, 10 years", count: 10 },
			{ label: "All", name: "All periods", count: null },
		],
		quarterly: [
			{ label: "1Y", name: "1Y, 4 quarters", count: 4 },
			{ label: "2Y", name: "2Y, 8 quarters", count: 8 },
			{ label: "3Y", name: "3Y, 12 quarters", count: 12 },
		],
	};

/**
 * The span that a view opens with: the shortest on a phone, and the second
 * (5Y or 2Y) on a desktop.
 */
export function defaultSpan(view: PeriodView, phone: boolean): string {
	return SPAN_OPTIONS[view][phone ? 0 : 1].label;
}

function node(
	key: string,
	label: string,
	kind: TreeRowKind,
	reads: readonly string[],
	value: (read: LineReader) => Nullable<number>,
	children: readonly TreeNode[] = [],
): TreeNode {
	return { key, label, kind, other: false, reads, value, children };
}

/** A line of the file. A `sign` of `-1` shows an outflow below zero. */
function line(
	key: string,
	label: string,
	kind: TreeRowKind = "line",
	sign: 1 | -1 = 1,
	children: readonly TreeNode[] = [],
): TreeNode {
	return node(
		key,
		label,
		kind,
		[key],
		(read) => {
			const value = read(key);
			return value === null ? null : sign * value;
		},
		children,
	);
}

/**
 * The rest of `total` once its `parts` are taken out. A missing part counts
 * as zero. A `sign` of `-1` shows the rest as an outflow.
 */
function other(
	key: string,
	label: string,
	total: string,
	parts: readonly string[],
	sign: 1 | -1 = 1,
): TreeNode {
	return {
		...node(key, label, "line", [total, ...parts], (read) => {
			const whole = read(total);
			if (whole === null) return null;
			return (
				sign * parts.reduce((rest, part) => rest - (read(part) ?? 0), whole)
			);
		}),
		other: true,
	};
}

/** An "Other …" row whose rest `value` computes by hand. */
function rest(
	key: string,
	label: string,
	kind: TreeRowKind,
	reads: readonly string[],
	value: (read: LineReader) => Nullable<number>,
): TreeNode {
	return { ...node(key, label, kind, reads, value), other: true };
}

/** `numerator` over `denominator`, as a fraction, or `null` when `denominator` is not above zero. */
function margin(
	key: string,
	label: string,
	numerator: string,
	denominator: string,
): TreeNode {
	return node(key, label, "margin", [numerator, denominator], (read) => {
		const top = read(numerator);
		const bottom = read(denominator);
		return top === null || bottom === null || bottom <= 0 ? null : top / bottom;
	});
}

/** The sum of `lines`, or `null` when every line is missing. */
function sum(key: string, label: string, lines: readonly string[]): TreeNode {
	return node(key, label, "line", lines, (read) => {
		const values = lines.map(read).filter((value) => value !== null);
		return values.length === 0 ? null : values.reduce((a, b) => a + b, 0);
	});
}

const OPERATING_PARTS = ["ResearchDevelopment", "SellingGeneralAdmin"];

/** The rows of each statement, top to bottom, as DESIGN.md §8 "Financials" lists them. */
export const STATEMENT_TREES: Readonly<
	Record<StatementKey, readonly TreeNode[]>
> = {
	income: [
		line("Revenue", "Total revenue", "subtotal"),
		line("CostOfRevenue", "Cost of revenue"),
		line("GrossProfit", "Gross profit", "subtotal", 1, [
			margin("grossMargin", "Gross margin", "GrossProfit", "Revenue"),
		]),
		line("OperatingExpenses", "Operating expenses", "line", 1, [
			line("ResearchDevelopment", "Research and development"),
			line("SellingGeneralAdmin", "Selling, general and administrative"),
			other(
				"otherOperating",
				"Other operating expenses",
				"OperatingExpenses",
				OPERATING_PARTS,
			),
		]),
		line("OperatingIncome", "Operating income", "subtotal", 1, [
			margin(
				"operatingMargin",
				"Operating margin",
				"OperatingIncome",
				"Revenue",
			),
		]),
		other("otherIncome", "Other income", "PretaxIncome", ["OperatingIncome"]),
		line("IncomeTaxExpense", "Income tax"),
		line("NetIncome", "Net income", "key", 1, [
			margin("netMargin", "Net margin", "NetIncome", "Revenue"),
		]),
		line("EarningsPerShareDiluted", "Diluted EPS, split-adjusted", "perShare"),
	],
	balance: [
		line("Assets", "Total assets", "key", 1, [
			line("CurrentAssets", "Current assets", "subtotal", 1, [
				line("CashAndEquivalents", "Cash and equivalents"),
				line("ShortTermInvestments", "Short-term investments"),
				line("AccountsReceivable", "Accounts receivable"),
				line("Inventory", "Inventory"),
				other("otherCurrentAssets", "Other current assets", "CurrentAssets", [
					"CashAndEquivalents",
					"ShortTermInvestments",
					"AccountsReceivable",
					"Inventory",
				]),
			]),
			line("NonCurrentAssets", "Non-current assets", "subtotal", 1, [
				line("PropertyPlantEquipment", "Property, plant and equipment"),
				sum("goodwillAndIntangibles", "Goodwill and intangibles", [
					"Goodwill",
					"IntangibleAssets",
				]),
				other(
					"otherNonCurrentAssets",
					"Other non-current assets",
					"NonCurrentAssets",
					["PropertyPlantEquipment", "Goodwill", "IntangibleAssets"],
				),
			]),
		]),
		line("Liabilities", "Total liabilities", "key", 1, [
			line("CurrentLiabilities", "Current liabilities", "subtotal", 1, [
				line("AccountsPayable", "Accounts payable"),
				other(
					"otherCurrentLiabilities",
					"Other current liabilities",
					"CurrentLiabilities",
					["AccountsPayable"],
				),
			]),
			line("NonCurrentLiabilities", "Non-current liabilities", "subtotal", 1, [
				line("LongTermDebt", "Long-term debt"),
				other(
					"otherNonCurrentLiabilities",
					"Other non-current liabilities",
					"NonCurrentLiabilities",
					["LongTermDebt"],
				),
			]),
		]),
		line("Equity", "Shareholders’ equity", "key", 1, [
			line("RetainedEarnings", "Retained earnings"),
			line("AccumulatedOtherComprehensiveIncome", "Other comprehensive income"),
			other("otherEquity", "Common stock and other", "Equity", [
				"RetainedEarnings",
				"AccumulatedOtherComprehensiveIncome",
			]),
		]),
	],
	cashFlow: [
		line("OperatingCashFlow", "Operating cash flow", "key", 1, [
			line("NetIncome", "Net income"),
			line("DepreciationAmortization", "Depreciation and amortization"),
			line("ShareBasedCompensation", "Share-based compensation"),
			other(
				"otherOperatingCash",
				"Working capital and other",
				"OperatingCashFlow",
				["NetIncome", "DepreciationAmortization", "ShareBasedCompensation"],
			),
		]),
		line("InvestingCashFlow", "Investing cash flow", "key", 1, [
			line("CapitalExpenditures", "Capital expenditures", "line", -1),
			rest(
				"otherInvesting",
				"Other investing",
				"line",
				["InvestingCashFlow", "CapitalExpenditures"],
				(read) => {
					const total = read("InvestingCashFlow");
					return total === null
						? null
						: total + (read("CapitalExpenditures") ?? 0);
				},
			),
		]),
		line("FinancingCashFlow", "Financing cash flow", "key", 1, [
			line("ShareRepurchases", "Share repurchases", "line", -1),
			line("DividendsPaid", "Dividends paid", "line", -1),
			rest(
				"otherFinancing",
				"Other financing",
				"line",
				["FinancingCashFlow", "ShareRepurchases", "DividendsPaid"],
				(read) => {
					const total = read("FinancingCashFlow");
					return total === null
						? null
						: total +
								(read("ShareRepurchases") ?? 0) +
								(read("DividendsPaid") ?? 0);
				},
			),
		]),
		line("NetChangeInCash", "Net change in cash", "subtotal"),
		node(
			"freeCashFlow",
			"Free cash flow",
			"freeCashFlow",
			["OperatingCashFlow", "CapitalExpenditures"],
			(read) => {
				const operating = read("OperatingCashFlow");
				const capex = read("CapitalExpenditures");
				return operating === null || capex === null ? null : operating - capex;
			},
		),
	],
};

/**
 * The rows of the income statement of a bank. It has no gross margin and no
 * operating margin, as in gold. The income before tax and its margin stand in
 * place of "Other income", because most banks have no operating income.
 */
const BANK_INCOME_TREE: readonly TreeNode[] = STATEMENT_TREES.income.map(
	(one) => {
		if (one.key === "otherIncome") {
			return line("PretaxIncome", "Income before tax", "subtotal", 1, [
				margin("pretaxMargin", "Pretax margin", "PretaxIncome", "Revenue"),
			]);
		}
		return one.key === "GrossProfit" || one.key === "OperatingIncome"
			? { ...one, children: [] }
			: one;
	},
);

/** Returns the rows of `statement` for a company with the industry `template`. */
export function statementTree(
	statement: StatementKey,
	template: Nullable<IndustryTemplate>,
): readonly TreeNode[] {
	return statement === "income" && template === "bank"
		? BANK_INCOME_TREE
		: STATEMENT_TREES[statement];
}

/** The rows that a statement opens with: the totals of assets and liabilities. */
export const OPEN_AT_START: Readonly<Record<StatementKey, readonly string[]>> =
	{
		income: [],
		balance: ["Assets", "Liabilities"],
		cashFlow: [],
	};

const MONTHS = new Intl.DateTimeFormat("en-US", {
	month: "short",
	year: "numeric",
	timeZone: "UTC",
});

function monthOf(period: FiscalPeriod): string {
	return MONTHS.format(new Date(`${period.endsOn}T00:00:00Z`));
}

/**
 * Returns every column of `statement` in `view`, newest first. The annual
 * view opens with a TTM column when the latest quarter ends after the latest
 * fiscal year. TTM sums the latest four quarters. A balance sheet states a
 * moment, so its column is the latest quarter and reads "Latest". A TTM
 * value is derived when one of its quarters is. An annual value never is.
 */
export function statementColumns(
	file: CompanyFile,
	statement: StatementKey,
	view: PeriodView,
): StatementColumn[] {
	const block = file.financials[view];
	const periods = block.periods
		.map((period, index) => periodColumn(block, period, index, view))
		.reverse();
	if (view === "quarterly") return periods;
	const ttm = trailingColumn(file.financials.quarterly, statement, block);
	return ttm === null ? periods : [ttm, ...periods];
}

function periodColumn(
	block: FinancialsBlock,
	period: FiscalPeriod,
	index: number,
	view: PeriodView,
): StatementColumn {
	return {
		key: period.endsOn,
		label: period.label,
		note: monthOf(period),
		ttm: false,
		read: (concept) => block.line(concept)[index] ?? null,
		derived: (concept) =>
			view === "quarterly" && block.derived(concept)[index] === true,
	};
}

function trailingColumn(
	quarters: FinancialsBlock,
	statement: StatementKey,
	years: FinancialsBlock,
): Nullable<StatementColumn> {
	const latest = quarters.periods.at(-1);
	const latestYear = years.periods.at(-1);
	const balance = statement === "balance";
	if (latest === undefined || (!balance && quarters.periods.length < 4)) {
		return null;
	}
	if (latestYear !== undefined && latest.endsOn <= latestYear.endsOn) {
		return null;
	}
	const last = quarters.periods.length - 1;
	const window = [last - 3, last - 2, last - 1, last];
	return {
		key: "ttm",
		label: balance ? "Latest" : "TTM",
		note: `${balance ? "" : "to "}${monthOf(latest)}`,
		ttm: true,
		read: (concept) => {
			const values = quarters.line(concept);
			if (balance) return values[last] ?? null;
			const four = window.map((index) => values[index] ?? null);
			return four.includes(null)
				? null
				: four.reduce<number>((total, value) => total + (value ?? 0), 0);
		},
		derived: (concept) => {
			const flags = quarters.derived(concept);
			return balance
				? flags[last] === true
				: window.some((index) => flags[index] === true);
		},
	};
}

/**
 * Returns the columns that `span` shows: the TTM column, if any, then the
 * newest `span.count` periods. A span of `null` shows every period.
 */
export function spanColumns(
	columns: readonly StatementColumn[],
	span: SpanOption,
): StatementColumn[] {
	const trailing = columns.filter(({ ttm }) => ttm);
	const periods = columns.filter(({ ttm }) => !ttm);
	return [
		...trailing,
		...(span.count === null ? periods : periods.slice(0, span.count)),
	];
}

/**
 * Returns `nodes` without the rows that have no value in any of `columns`,
 * and without the "Other …" rows whose parts add up in every column. A total
 * without a value stays when a row under it has one.
 */
export function presentNodes(
	nodes: readonly TreeNode[],
	columns: readonly StatementColumn[],
): TreeNode[] {
	return nodes.flatMap((one) => {
		const children = presentNodes(one.children, columns);
		const values = columns.map(({ read }) => one.value(read));
		const present = one.other
			? values.some((value) => value !== null && value !== 0)
			: values.some((value) => value !== null) || children.length > 0;
		return present ? [{ ...one, children }] : [];
	});
}

/** A row that the table shows, with its depth in the tree. */
export interface VisibleRow {
	readonly node: TreeNode;
	readonly depth: number;
}

/** Returns the rows of `nodes` top to bottom, with the children of each open row. */
export function visibleRows(
	nodes: readonly TreeNode[],
	open: ReadonlySet<string>,
	depth = 0,
): VisibleRow[] {
	return nodes.flatMap((one) => [
		{ node: one, depth },
		...(open.has(one.key) ? visibleRows(one.children, open, depth + 1) : []),
	]);
}

/**
 * Returns the key of the row that the table shows for `key`: the row itself
 * when it shows, or else the nearest row above it that shows, such as current
 * assets for a closed cash row. Returns `null` when `key` names no row.
 */
export function shownRow(
	nodes: readonly TreeNode[],
	open: ReadonlySet<string>,
	key: string | null,
): string | null {
	for (const one of nodes) {
		if (one.key === key) return key;
		const below = shownRow(one.children, open, key);
		if (below !== null) return open.has(one.key) ? below : one.key;
	}
	return null;
}

/** Returns the keys of every row of `nodes` that rolls up other rows. */
export function parentKeys(nodes: readonly TreeNode[]): string[] {
	return nodes.flatMap((one) =>
		one.children.length === 0 ? [] : [one.key, ...parentKeys(one.children)],
	);
}

/** Returns `true` when a value of `one` in `column` rests on a derived quarter. */
export function isDerived(one: TreeNode, column: StatementColumn): boolean {
	return one.reads.some((concept) => column.derived(concept));
}

/** The unit of the amounts of a table, such as `USD billions`. */
export interface TableUnit {
	readonly label: string;
	readonly divisor: number;
}

const SCALES = [
	{ word: "billions", divisor: 1e9 },
	{ word: "millions", divisor: 1e6 },
	{ word: "thousands", divisor: 1e3 },
] as const;

/**
 * Returns the unit of the amounts of `nodes` in `columns`: billions when the
 * largest amount reaches a billion, then millions, then thousands.
 */
export function tableUnit(
	nodes: readonly TreeNode[],
	columns: readonly StatementColumn[],
	currency: string,
): TableUnit {
	const largest = Math.max(
		0,
		...allNodes(nodes)
			.filter(({ kind }) => kind !== "margin" && kind !== "perShare")
			.flatMap((one) =>
				columns.map(({ read }) => Math.abs(one.value(read) ?? 0)),
			),
	);
	const scale =
		SCALES.find(({ divisor }) => largest >= divisor) ??
		SCALES[SCALES.length - 1];
	return { label: `${currency} ${scale.word}`, divisor: scale.divisor };
}

function allNodes(nodes: readonly TreeNode[]): TreeNode[] {
	return nodes.flatMap((one) => [one, ...allNodes(one.children)]);
}

const ONE_DECIMAL = new Intl.NumberFormat("en-US", {
	minimumFractionDigits: 1,
	maximumFractionDigits: 1,
});
const TWO_DECIMALS = new Intl.NumberFormat("en-US", {
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

/**
 * Returns the text of `value` in a row of `kind`: an amount in `unit`, such
 * as `346.4`, an amount per share with two decimals, or a margin as a
 * percent, such as `46.2%`. A negative value stands in parentheses, as in
 * an annual report, such as `(32.9)`, unless it rounds to zero.
 */
export function cellText(
	kind: TreeRowKind,
	value: number,
	unit: TableUnit,
): string {
	const text =
		kind === "margin"
			? `${ONE_DECIMAL.format(value * 100)}%`
			: kind === "perShare"
				? TWO_DECIMALS.format(value)
				: ONE_DECIMAL.format(value / unit.divisor);
	if (/^-0\.0+%?$/.test(text)) return text.slice(1);
	return text.startsWith("-") ? `(${text.slice(1)})` : text;
}

/**
 * Returns what a screen reader hears for the cell text `text`, as
 * {@link cellText} writes it. A missing figure is "no value", a figure in
 * parentheses is "minus" and the figure, since a screen reader does not speak
 * the parentheses, and a derived figure ends in ", derived".
 */
export function spokenCell(text: string | null, derived: boolean): string {
	if (text === null) return "no value";
	const figure = text.endsWith(")") ? `minus ${text.slice(1, -1)}` : text;
	return derived ? `${figure}, derived` : figure;
}

/**
 * Returns the caption of the table: the columns that it shows in their order
 * on the screen, then the unit, such as
 * `FY2022 to FY2026, then trailing twelve months · USD billions`.
 */
export function tableCaption(
	columns: readonly StatementColumn[],
	statement: StatementKey,
	unit: TableUnit,
): string {
	const periods = columns.filter(({ ttm }) => !ttm);
	const newest = periods[0]?.label;
	const oldest = periods.at(-1)?.label;
	const span =
		newest === undefined
			? ""
			: newest === oldest
				? newest
				: `${oldest} to ${newest}`;
	const trailing = columns.some(({ ttm }) => ttm)
		? statement === "balance"
			? "latest quarter"
			: "trailing twelve months"
		: "";
	const parts =
		span === ""
			? trailing.charAt(0).toUpperCase() + trailing.slice(1)
			: [span, trailing].filter((part) => part !== "").join(", then ");
	return parts === "" ? unit.label : `${parts} · ${unit.label}`;
}
