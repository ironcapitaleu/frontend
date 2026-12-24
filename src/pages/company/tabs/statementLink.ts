import type {
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import type { IndustryTemplate } from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import type { StatementKey } from "./statementTable";
import {
	isDerived,
	type StatementColumn,
	type TreeNode,
	type TreeRowKind,
} from "./statementTree";

/**
 * The keys of the ticked rows of a statement. The keys hold no order: the
 * table sets the slot, and so the color, of each row (see {@link tickedRows}).
 */
export type Ticks = readonly string[];

/** The number of rows that card 2.2 charts at most, one per chart color. */
export const TICK_SLOTS = 3;

/** The rows that card 2.2 charts at the start: the three totals of the statement. */
export const DEFAULT_TICKS: Readonly<Record<StatementKey, Ticks>> = {
	income: ["Revenue", "OperatingIncome", "NetIncome"],
	balance: ["Assets", "Liabilities", "Equity"],
	cashFlow: ["OperatingCashFlow", "InvestingCashFlow", "FinancingCashFlow"],
};

/**
 * Returns the rows that card 2.2 charts at the start for a company with the
 * industry `template`. A bank starts with its income before tax, because most
 * banks have no operating income.
 */
export function defaultTicks(
	template: Nullable<IndustryTemplate>,
): Readonly<Record<StatementKey, Ticks>> {
	return template === "bank"
		? { ...DEFAULT_TICKS, income: ["Revenue", "PretaxIncome", "NetIncome"] }
		: DEFAULT_TICKS;
}

/** A margin and an amount per share take no tick, since card 2.2 charts amounts. */
const UNCHARTED: ReadonlySet<TreeRowKind> = new Set(["margin", "perShare"]);

/** Returns `true` when a row of `kind` carries a tick box. */
export function isChartable(kind: TreeRowKind): boolean {
	return !UNCHARTED.has(kind);
}

/**
 * Returns `ticks` with `key` toggled, as the reader sees it in `slots`. A row
 * with a slot leaves. Any other row joins while a slot is free, and the ticks
 * stay as they are when every slot is taken.
 */
export function toggleTick(
	ticks: Ticks,
	key: string,
	slots: ReadonlyMap<string, number>,
): Ticks {
	if (slots.has(key)) return ticks.filter((one) => one !== key);
	if (slots.size >= TICK_SLOTS) return ticks;
	return [...ticks, key];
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

/**
 * Returns the ticked rows that `nodes` holds, in the order of the table, at
 * most {@link TICK_SLOTS}. The nth row takes slot n. So the same ticked rows
 * always take the same colors, and a ticked key that the table lacks takes
 * no slot.
 */
export function tickedRows(
	nodes: readonly TreeNode[],
	ticks: Ticks,
): TickedRow[] {
	return allNodes(nodes)
		.filter((node) => ticks.includes(node.key))
		.slice(0, TICK_SLOTS)
		.map((node, slot) => ({ node, slot }));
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
