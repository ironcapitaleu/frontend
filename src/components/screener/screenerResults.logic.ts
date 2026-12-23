// Pure rules of the screener results: the four figures of the list on a phone,
// and how many results show after "Show more".

import type { ScreenerRow } from "@/lib/screener/source";

import type { FilterState, SortConfig } from "./screener.logic";
import {
	COLUMNS,
	NUMBER_COLUMNS,
	type NumberColumn,
} from "./ScreenerTable.logic";

/** How many figures one entry of the list holds. */
const LIST_COLUMN_COUNT = 4;

/** The figures that show where no filter takes the place. */
const LIST_DEFAULTS: readonly NumberColumn[] = [
	COLUMNS.revenueTtm,
	COLUMNS.revenueGrowthTtm,
	COLUMNS.operatingMarginTtm,
	COLUMNS.freeCashFlowMarginTtm,
];

/**
 * The four figures of the list on a phone: those of the active filters in the
 * order of the table, then revenue, growth, operating margin, and FCF margin.
 * If the list sorts by another figure, that figure takes the last place, so
 * the reader sees what the order follows.
 */
export function listColumns(
	filters: FilterState,
	sortConfig: SortConfig,
): readonly NumberColumn[] {
	const filtered = NUMBER_COLUMNS.filter(
		({ field }) => filters.ranges[field] !== undefined,
	);
	const columns = [...new Set([...filtered, ...LIST_DEFAULTS])].slice(
		0,
		LIST_COLUMN_COUNT,
	);
	const sorted = NUMBER_COLUMNS.find(({ field }) => field === sortConfig.field);
	return sorted === undefined || columns.includes(sorted)
		? columns
		: [...columns.slice(0, -1), sorted];
}

/** The accessible name of the head that sorts, such as `Revenue, highest first`. */
export function sortedName(
	name: string,
	{ field, direction }: SortConfig,
): string {
	if (field === "name") {
		return `${name}, ${direction === "asc" ? "A to Z" : "Z to A"}`;
	}
	return `${name}, ${direction === "asc" ? "lowest first" : "highest first"}`;
}

/** The rows, the filters, and the sort that the results show. `rows` is `null` while the data loads. */
export interface ResultsView {
	readonly rows: readonly ScreenerRow[] | null;
	readonly filters: FilterState;
	readonly sortConfig: SortConfig;
}

/** How many results show, and for which view the reader pressed "Show more". */
export interface PageStep extends ResultsView {
	readonly count: number;
}

/**
 * The step for `view`. The step holds while the rows, the filters, and the
 * sort are the same objects as in `step`. A change of any starts a new step
 * at `pageSize` results, so a sort that returns to an earlier value cannot
 * bring an old step back.
 */
export function pageStepFor(
	step: PageStep,
	view: ResultsView,
	pageSize: number,
): PageStep {
	const holds =
		step.rows === view.rows &&
		step.filters === view.filters &&
		step.sortConfig === view.sortConfig;
	return holds ? step : { ...view, count: pageSize };
}
