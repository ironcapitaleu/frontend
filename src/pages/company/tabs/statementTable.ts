import type { Nullable } from "../../../lib/company/types";
import {
	allNodes,
	presentNodes,
	type StatementColumn,
	type TreeNode,
	type TreeRowKind,
} from "./statementTree";

/** A statement of the Financials tab. */
export type StatementKey = "income" | "balance" | "cashFlow";

/** The statements in the order of the statement switch (DESIGN.md §8 "Financials"). */
export const STATEMENTS: readonly {
	readonly key: StatementKey;
	readonly label: string;
	/** The card titles name the statement in title case, such as `Income Statement`. */
	readonly title: string;
}[] = [
	{ key: "income", label: "Income statement", title: "Income Statement" },
	{ key: "balance", label: "Balance sheet", title: "Balance Sheet" },
	{ key: "cashFlow", label: "Cash flow", title: "Cash Flow" },
];

/**
 * What a row holds: an amount in the currency of the file, an amount per
 * share, or a ratio that reads as a percent.
 */
export type RowUnit = "amount" | "perShare" | "percent";

/** One row of the statement table, with one value per period of the table. */
export interface StatementRow {
	readonly key: string;
	readonly label: string;
	readonly unit: RowUnit;
	readonly values: readonly Nullable<number>[];
}

/** The table of one statement in one view: the labels of the periods newest first, and the rows. */
export interface StatementTable {
	readonly periods: readonly string[];
	readonly rows: readonly StatementRow[];
}

/**
 * Returns the table that "Download all periods (CSV)" saves: every row of
 * `nodes`, open or not, over the periods of `columns`. So the file holds the
 * rows and the values of card 2.1. The TTM column stays off, since its months
 * overlap the fiscal years, and a row with a value only there stays off too.
 * Without a period, the table has no rows.
 */
export function statementTable(
	nodes: readonly TreeNode[],
	columns: readonly StatementColumn[],
): StatementTable {
	const periods = columns.filter(({ ttm }) => !ttm);
	return {
		periods: periods.map(({ label }) => label),
		rows: allNodes(presentNodes(nodes, periods)).map((node) => ({
			key: node.key,
			label: node.label,
			unit: unitOf(node.kind),
			values: periods.map(({ read }) => node.value(read)),
		})),
	};
}

function unitOf(kind: TreeRowKind): RowUnit {
	if (kind === "margin") return "percent";
	return kind === "perShare" ? "perShare" : "amount";
}
