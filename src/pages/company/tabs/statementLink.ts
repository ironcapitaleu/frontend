import type {
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import type { Nullable } from "../../../lib/company/types";
import type { StatementKey } from "./statementTable";
import {
	isDerived,
	type StatementColumn,
	type TreeNode,
	type TreeRowKind,
} from "./statementTree";

/**
 * The ticked rows of a statement: one slot per color of card 2.2. The ticked
 * rows fill the first slots in the order of the table, and the free slots,
 * `null`, follow. So the same ticked rows always take the same colors.
 */
export type Ticks = readonly Nullable<string>[];

/** The rows that card 2.2 charts at the start: the three totals of the statement. */
export const DEFAULT_TICKS: Readonly<Record<StatementKey, Ticks>> = {
	income: ["Revenue", "OperatingIncome", "NetIncome"],
	balance: ["Assets", "Liabilities", "Equity"],
	cashFlow: ["OperatingCashFlow", "InvestingCashFlow", "FinancingCashFlow"],
};

/** A margin and an amount per share take no tick, since card 2.2 charts amounts. */
const UNCHARTED: ReadonlySet<TreeRowKind> = new Set(["margin", "perShare"]);

/** Returns `true` when a row of `kind` carries a tick box. */
export function isChartable(kind: TreeRowKind): boolean {
	return !UNCHARTED.has(kind);
}

/**
 * Returns `ticks` with `key` toggled. A ticked row leaves, and an unticked
 * row joins while a slot is free. The ticked rows then fill the slots in the
 * order of `nodes`, the rows of the table, and with no free slot the ticks
 * stay as they are. A key that `nodes` lacks keeps its place after the rows
 * of the table.
 */
export function toggleTick(
	ticks: Ticks,
	key: string,
	nodes: readonly TreeNode[],
): Ticks {
	const ticked = ticks.filter((one): one is string => one !== null);
	if (!ticked.includes(key) && ticked.length === ticks.length) return ticks;
	const next = ticked.includes(key)
		? ticked.filter((one) => one !== key)
		: [...ticked, key];
	const order = allNodes(nodes).map((one) => one.key);
	const rank = (one: string) =>
		order.includes(one) ? order.indexOf(one) : order.length;
	const sorted = [...next].sort((a, b) => rank(a) - rank(b));
	return ticks.map((_, slot) => sorted[slot] ?? null);
}

/**
 * Returns the pinned periods after a click on the period `end`. A plain click
 * pins `end` alone, or clears the pin when `end` is the only pinned period.
 * An additive click, with ⌘ or Ctrl or by touch, adds `end` or removes it.
 */
export function togglePin(
	pins: readonly string[],
	end: string,
	additive: boolean,
): string[] {
	if (additive) {
		return pins.includes(end)
			? pins.filter((one) => one !== end)
			: [...pins, end];
	}
	return pins.length === 1 && pins[0] === end ? [] : [end];
}

/** A ticked row in card 2.2: its row and its slot, which sets its color. */
export interface TickedRow {
	readonly node: TreeNode;
	readonly slot: number;
}

/** Returns the ticked rows that `nodes` holds, in slot order. */
export function tickedRows(
	nodes: readonly TreeNode[],
	ticks: Ticks,
): TickedRow[] {
	const byKey = new Map(allNodes(nodes).map((one) => [one.key, one]));
	return ticks.flatMap((key, slot) => {
		const node = key === null ? undefined : byKey.get(key);
		return node === undefined ? [] : [{ node, slot }];
	});
}

/**
 * Returns the data of card 2.2: one series per ticked row over `columns`.
 * The TTM column stays off, since its months overlap the fiscal years. A
 * value is derived where the table marks the cell derived.
 */
export function tickedChart(
	rows: readonly TickedRow[],
	columns: readonly StatementColumn[],
	format: (value: number) => string,
): ChartSeriesProps {
	const periods = columns.filter(({ ttm }) => !ttm);
	return {
		periods: periods.map(({ key, label }) => ({ label, end: key })),
		series: rows.map(
			({ node }): ChartSeries => ({
				key: node.key,
				name: node.label,
				points: periods.map((column) => ({
					value: node.value(column.read),
					derived: isDerived(node, column),
				})),
				format,
			}),
		),
	};
}

/** The change and the sum of one series over the pinned periods. */
export interface PinnedTotal {
	readonly key: string;
	readonly name: string;
	/** The newest pinned value minus the oldest, or `null` when one is missing. */
	readonly change: Nullable<number>;
	/** The sum of the pinned values, or `null` when one is missing or the statement states a moment. */
	readonly sum: Nullable<number>;
}

/**
 * Returns the change and the sum of each series of `data` over the pinned
 * periods, or `[]` when fewer than two of them are periods of `data`. A
 * balance sheet states a moment, so its amounts take no sum.
 */
export function pinnedTotals(
	data: ChartSeriesProps,
	pins: readonly string[],
	statement: StatementKey,
): PinnedTotal[] {
	const indices = data.periods
		.map((period, index) => ({ end: period.end, index }))
		.filter(({ end }) => pins.includes(end))
		.sort((a, b) => a.end.localeCompare(b.end))
		.map(({ index }) => index);
	if (indices.length < 2) return [];
	return data.series.map(({ key, name, points }) => {
		const values = indices.map((index) => points[index]?.value ?? null);
		const complete = !values.includes(null);
		const first = values[0] ?? null;
		const last = values.at(-1) ?? null;
		return {
			key,
			name,
			change: first === null || last === null ? null : last - first,
			sum:
				complete && statement !== "balance"
					? values.reduce<number>((total, value) => total + (value ?? 0), 0)
					: null,
		};
	});
}

/** The row of the cash flow table that each row of the cash bridge shows. */
export const BRIDGE_ROWS: Readonly<Record<string, string>> = {
	netIncome: "NetIncome",
	depreciation: "DepreciationAmortization",
	shareBasedCompensation: "ShareBasedCompensation",
	workingCapital: "otherOperatingCash",
	operatingCashFlow: "OperatingCashFlow",
	capitalExpenditures: "CapitalExpenditures",
	freeCashFlow: "freeCashFlow",
	otherInvesting: "otherInvesting",
	shareRepurchases: "ShareRepurchases",
	dividendsPaid: "DividendsPaid",
	otherFinancing: "otherFinancing",
	netChange: "NetChangeInCash",
};

function allNodes(nodes: readonly TreeNode[]): TreeNode[] {
	return nodes.flatMap((one) => [one, ...allNodes(one.children)]);
}
