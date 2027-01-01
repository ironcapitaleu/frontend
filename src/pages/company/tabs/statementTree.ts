import type {
	CompanyFile,
	FinancialsBlock,
	FiscalPeriod,
	IndustryTemplate,
} from "../../../lib/company/companyFile";
import type {
	LayoutRow,
	LayoutTerm,
	OtherRow,
	StatementLayout,
	StatementLayouts,
} from "../../../lib/company/statementLayouts";
import type { PeriodView } from "../../../lib/company/tabs";
import type { Nullable } from "../../../lib/company/types";
import { elementWords } from "./elementWords";
import type { StatementKey } from "../../../lib/company/types";

/** Reads the value of a line in one column, or `null` when the column lacks it. */
export type LineReader = (line: string) => Nullable<number>;

/**
 * How a row reads: a line, a subtotal, a key total, a margin under the line
 * it divides, an amount per share, or free cash flow.
 */
export type TreeRowKind =
	"line" | "subtotal" | "key" | "margin" | "perShare" | "freeCashFlow";

/** One line that an "Other …" row or a row of a bridge adds or subtracts. */
export interface RestPart {
	readonly name: string;
	readonly concept: string;
	readonly operator: "+" | "−";
	/** `true` for a line without which the row has no value: the total, and the start of a step. */
	readonly needed: boolean;
	/** The lines that this one stands in for. It counts only when none of them has a value. */
	readonly insteadOf: readonly string[];
}

/** One row of a statement tree and the rows it rolls up. */
export interface TreeNode {
	readonly key: string;
	readonly label: string;
	readonly kind: TreeRowKind;
	/** The indent of the row, from 0. A part can stand above its total, so the place in the tree does not set it. */
	readonly depth: number;
	/** `true` for an "Other …" row, which holds the rest of its total. */
	readonly other: boolean;
	/** The lines behind an "Other …" row: its total, less its other parts. */
	readonly rest?: readonly RestPart[];
	/** The lines that the value reads in one column. A derived line makes the value derived. */
	readonly reads: (read: LineReader) => readonly string[];
	readonly value: (read: LineReader) => Nullable<number>;
	readonly children: readonly TreeNode[];
}

/** The key of the TTM column, and of the "Latest" column of a balance sheet. */
export const TTM = "ttm";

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

/** Returns the layout of a company with the industry `template`. A company without one gets the layout `industrial`. */
export function layoutOf(
	layouts: StatementLayouts,
	template: Nullable<IndustryTemplate>,
): StatementLayout {
	return layouts[template ?? "industrial"];
}

/**
 * Returns the rows of `statement` top to bottom: the rows of `layout`, each
 * margin under the line it divides, and then the rows that the layout does not
 * hold. These are the amounts per share of the income statement, and the free
 * cash flow.
 */
export function statementTree(
	statement: StatementKey,
	layout: StatementLayout,
): readonly TreeNode[] {
	const names = new Map(
		layout[statement].flatMap(({ kind, concept, label }) =>
			kind === "concept" ? [[concept, label] as const] : [],
		),
	);
	const rows = layoutTree(statement, layout[statement], names);
	if (statement === "income") {
		return [...withMargins(rows), ...PER_SHARE_ROWS];
	}
	return statement === "cashFlow" ? [...rows, FREE_CASH_FLOW] : rows;
}

/**
 * Builds the tree of `rows`. A row holds the deeper rows under it if they are
 * its parts, so the table can close them. If they are steps to the next total,
 * they stand beside the row and always show, at their own depth. Rows above
 * the first total, such as the interest income of a bank, stay beside it too.
 * `names` holds the label of each line of the statement.
 */
function layoutTree(
	statement: StatementKey,
	rows: readonly LayoutRow[],
	names: ReadonlyMap<string, string>,
): readonly TreeNode[] {
	const tree: TreeNode[] = [];
	let at = 0;
	while (at < rows.length) {
		const row = rows[at];
		const end = rows.findIndex(
			({ depth }, index) => index > at && depth <= row.depth,
		);
		const deeper = rows.slice(at + 1, end === -1 ? rows.length : end);
		const below = layoutTree(statement, deeper, names);
		const isStep = leadsToNextTotal(statement, row, deeper);
		const partsAbove = (tree.at(-1)?.depth ?? 0) > row.depth;
		const children = isStep ? [] : below;
		tree.push({
			...layoutNode(statement, row, names),
			kind: rowKind(row, partsAbove || children.length > 0),
			children,
		});
		if (isStep) tree.push(...below);
		at += deeper.length + 1;
	}
	return tree;
}

/**
 * Returns `true` when the rows of `deeper` lead from `row` to the next total,
 * and are not parts of `row`. That is so under each total of the income
 * statement, and where an "Other …" row starts from `row`, such as "Working
 * capital and other" from the net income of the cash flow.
 */
function leadsToNextTotal(
	statement: StatementKey,
	row: LayoutRow,
	deeper: readonly LayoutRow[],
): boolean {
	if (statement === "income" && row.depth === 0) return true;
	return deeper.some(
		(one) =>
			one.kind === "other" &&
			one.terms.some(({ concept, start }) => start && concept === row.concept),
	);
}

function rowKind({ depth }: LayoutRow, isTotal: boolean): TreeRowKind {
	if (depth === 0) return "key";
	return isTotal ? "subtotal" : "line";
}

/**
 * Turns one row of the layout into a node without children. An outflow of the
 * cash flow and a deduction of the balance sheet show below zero. A cost of the
 * income statement shows as filed, above zero.
 */
function layoutNode(
	statement: StatementKey,
	row: LayoutRow,
	names: ReadonlyMap<string, string>,
): TreeNode {
	const sign = statement === "income" ? 1 : row.weight;
	const signed = (value: Nullable<number>) =>
		value === null ? null : sign * value;
	const shared = { label: row.label, kind: "line", depth: row.depth } as const;
	if (row.kind === "concept") {
		return {
			...shared,
			key: row.concept,
			other: false,
			reads: () => [row.concept],
			value: (read) => signed(read(row.concept)),
			children: [],
		};
	}
	const rest = restParts(row, names);
	return {
		...shared,
		key: `other${row.concept}`,
		other: true,
		rest,
		reads: (read) => countedParts(rest, read).map(({ concept }) => concept),
		value: (read) => signed(restOf(rest, read)),
		children: [],
	};
}

/** Returns the lines behind `row`: its total and each term. If a term has no value, its children stand in for it. */
function restParts(
	{ concept, terms }: OtherRow,
	names: ReadonlyMap<string, string>,
): readonly RestPart[] {
	const nameOf = (line: string) => names.get(line) ?? elementWords(line);
	const less = (
		some: readonly LayoutTerm[],
		weight: number,
		insteadOf: readonly string[],
	): RestPart[] =>
		some.flatMap((term) => [
			{
				name: nameOf(term.concept),
				concept: term.concept,
				operator: weight * term.weight > 0 ? "−" : "+",
				needed: term.start,
				insteadOf,
			},
			...less(term.children, weight * term.weight, [
				...insteadOf,
				term.concept,
			]),
		]);
	return [
		{
			name: nameOf(concept),
			concept,
			operator: "+",
			needed: true,
			insteadOf: [],
		},
		...less(terms, 1, []),
	];
}

/** Returns the lines of `parts` that count in one column. A line counts if it has a value and no line that it stands in for has one. */
export function countedParts(
	parts: readonly RestPart[],
	read: LineReader,
): readonly RestPart[] {
	return parts.filter(
		({ concept, insteadOf }) =>
			read(concept) !== null && insteadOf.every((line) => read(line) === null),
	);
}

/**
 * Returns the names of the lines of `parts` that have no value in one column. A
 * line is left out when one that it stands in for has a value. The "Other …" row
 * can still hold the amount of each line, or the rest of it when lines below
 * stand in for it.
 */
export function missingParts(
	parts: readonly RestPart[],
	read: LineReader,
): readonly string[] {
	return parts
		.filter(({ concept, insteadOf }) =>
			[concept, ...insteadOf].every((line) => read(line) === null),
		)
		.map(({ name }) => name);
}

/** Returns the value of an "Other …" row, or `null` when a needed line has no value. */
export function restOf(
	parts: readonly RestPart[],
	read: LineReader,
): Nullable<number> {
	if (parts.some(({ concept, needed }) => needed && read(concept) === null)) {
		return null;
	}
	return countedParts(parts, read).reduce((sum, { concept, operator }) => {
		const value = read(concept) ?? 0;
		return operator === "−" ? sum - value : sum + value;
	}, 0);
}

/** The margins over `Revenue`: the line that each divides, its key, and its label. */
const MARGINS: Readonly<Record<string, readonly [string, string]>> = {
	GrossProfit: ["grossMargin", "Gross margin"],
	OperatingIncome: ["operatingMargin", "Operating margin"],
	PretaxIncome: ["pretaxMargin", "Pretax margin"],
	NetIncome: ["netMargin", "Net margin"],
};

/**
 * Puts each margin under the row of its line. The pretax margin stands in for
 * the operating margin, so it shows only when `rows` holds no operating income.
 */
function withMargins(rows: readonly TreeNode[]): readonly TreeNode[] {
	const hasOperatingIncome = rows.some(({ key }) => key === "OperatingIncome");
	return rows.map((row) => {
		const margin = MARGINS[row.key];
		if (
			margin === undefined ||
			(row.key === "PretaxIncome" && hasOperatingIncome)
		) {
			return row;
		}
		return { ...row, children: [marginNode(...margin, row.key)] };
	});
}

/** `numerator` over `Revenue`, as a fraction, or `null` when the revenue is not above zero. */
function marginNode(key: string, label: string, numerator: string): TreeNode {
	return {
		key,
		label,
		kind: "margin",
		depth: 1,
		other: false,
		reads: () => [numerator, "Revenue"],
		value: (read) => {
			const top = read(numerator);
			const bottom = read("Revenue");
			return top === null || bottom === null || bottom <= 0
				? null
				: top / bottom;
		},
		children: [],
	};
}

const PER_SHARE_ROWS: readonly TreeNode[] = [
	perShareNode("EarningsPerShareBasic", "Basic EPS, split-adjusted"),
	perShareNode("EarningsPerShareDiluted", "Diluted EPS, split-adjusted"),
];

function perShareNode(key: string, label: string): TreeNode {
	return {
		key,
		label,
		kind: "perShare",
		depth: 0,
		other: false,
		reads: () => [key],
		value: (read) => read(key),
		children: [],
	};
}

/** The operating cash flow minus the capital expenditures. */
const FREE_CASH_FLOW: TreeNode = {
	key: "freeCashFlow",
	label: "Free cash flow",
	kind: "freeCashFlow",
	depth: 0,
	other: false,
	reads: () => ["OperatingCashFlow", "CapitalExpenditures"],
	value: (read) => {
		const operating = read("OperatingCashFlow");
		const capex = read("CapitalExpenditures");
		return operating === null || capex === null ? null : operating - capex;
	},
	children: [],
};

/** The rows that a statement opens with: the totals of the balance sheet, and the change in cash. */
export const OPEN_AT_START: Readonly<Record<StatementKey, readonly string[]>> =
	{
		income: [],
		balance: ["Assets", "LiabilitiesAndEquity", "Liabilities"],
		cashFlow: ["NetChangeInCash"],
	};

const MONTHS = new Intl.DateTimeFormat("en-US", {
	month: "short",
	year: "numeric",
	timeZone: "UTC",
});

function monthOf(period: FiscalPeriod): string {
	return MONTHS.format(new Date(`${period.endsOn}T00:00:00Z`));
}

/** The line of the cash flow that states a moment: the cash at the end of the period. */
const CASH_AT_THE_END = "CashAndRestrictedCash";

/**
 * Returns `true` if `line` of `statement` states a moment, as every line of a
 * balance sheet does. Its values over several periods add up to nothing.
 */
export function statesMoment(statement: StatementKey, line: string): boolean {
	return statement === "balance" || line === CASH_AT_THE_END;
}

/**
 * Returns every column of `statement` in `view`, newest first. The annual
 * view opens with a TTM column when the latest quarter ends after the latest
 * fiscal year. TTM sums the latest four quarters. A line that states a moment
 * takes the latest quarter instead (see {@link statesMoment}). The column of a
 * balance sheet holds only such lines, and reads "Latest". A TTM value is
 * derived when one of its quarters is. An annual value never is.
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

/**
 * Returns the indexes of the quarters behind a TTM value of `line`: the four
 * quarters that end with the index `last`. A line that states a moment takes
 * `last` alone.
 */
export function trailingQuarters(
	statement: StatementKey,
	line: string,
	last: number,
): readonly number[] {
	return statesMoment(statement, line)
		? [last]
		: [last - 3, last - 2, last - 1, last];
}

/**
 * Returns the reader of the four quarters up to `last`, which are the TTM column of
 * `statement` for the latest quarter. A line has no value when one of its quarters
 * has none.
 */
export function trailingReader(
	quarters: FinancialsBlock,
	statement: StatementKey,
	last: number = quarters.periods.length - 1,
): LineReader {
	return (concept) => {
		const line = quarters.line(concept);
		const values = trailingQuarters(statement, concept, last).map(
			(index) => line[index] ?? null,
		);
		return values.includes(null)
			? null
			: values.reduce<number>((total, value) => total + (value ?? 0), 0);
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
	return {
		key: TTM,
		label: balance ? "Latest" : "TTM",
		note: `${balance ? "" : "to "}${monthOf(latest)}`,
		ttm: true,
		read: trailingReader(quarters, statement),
		derived: (concept) => {
			const flags = quarters.derived(concept);
			return trailingQuarters(statement, concept, last).some(
				(index) => flags[index] === true,
			);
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

/** Returns the rows of `nodes` top to bottom, with the children of each open row. */
export function visibleRows(
	nodes: readonly TreeNode[],
	open: ReadonlySet<string>,
): TreeNode[] {
	return nodes.flatMap((one) => [
		one,
		...(open.has(one.key) ? visibleRows(one.children, open) : []),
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
	return one.reads(column.read).some((concept) => column.derived(concept));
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

/** Returns every row of `nodes` top to bottom, open or not. */
export function allNodes(nodes: readonly TreeNode[]): TreeNode[] {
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
