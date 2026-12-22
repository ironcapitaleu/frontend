// Builds the summary strip's cells from the result set and the universe. Kept
// pure so the medians test apart from the render.

import type { ScreenerRow } from "@/lib/screener/source";

import { COLUMNS, type NumberColumn } from "./ScreenerTable.logic";
import { type ChangeTone, MISSING } from "./format";
import { median } from "./screener.logic";

/** One cell of the summary strip. */
export interface SummaryCell {
	readonly label: string;
	/** The median of the result set, formatted. */
	readonly value: string;
	/** The median of the whole universe, formatted, for comparison. */
	readonly universe: string;
	readonly tone: ChangeTone;
}

/** The medians of DESIGN.md §7, "Filters": a label and the column of each. */
const SUMMARY_MEDIANS: readonly {
	readonly label: string;
	readonly column: NumberColumn;
}[] = [
	{ label: "Median growth", column: COLUMNS.revenueGrowthTtm },
	{ label: "Median operating margin", column: COLUMNS.operatingMarginTtm },
	{ label: "Median FCF margin", column: COLUMNS.freeCashFlowMarginTtm },
	{ label: "Median net debt", column: COLUMNS.netDebt },
	{ label: "Median common shares, 1Y change", column: COLUMNS.sharesChange1y },
];

/**
 * The five summary cells for a result set, compared with the universe. Each
 * cell reads and colors its median as the table reads and colors the column.
 * `matched` is expected to be a subset of `universe`.
 */
export function buildSummaryCells(
	matched: readonly ScreenerRow[],
	universe: readonly ScreenerRow[],
): SummaryCell[] {
	return SUMMARY_MEDIANS.map(({ label, column }) => {
		const value = median(matched.map((row) => row[column.field]));
		const all = median(universe.map((row) => row[column.field]));
		return {
			label,
			value: value === null ? MISSING : column.format(value),
			universe: all === null ? MISSING : column.format(all),
			tone: value === null ? "neutral" : (column.toneOf?.(value) ?? "neutral"),
		};
	});
}
