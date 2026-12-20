// Pure rules of the screener results: the sort menu on a phone, and how many
// results show after "Show more".

import type { ScreenerRow } from "@/lib/screener/source";

import type { FilterState, SortConfig } from "./screener.logic";
import { NUMBER_COLUMNS } from "./ScreenerTable.logic";

/** One choice of the sort menu. A `null` sort is the default order. */
export interface SortOption {
	readonly label: string;
	readonly sort: SortConfig | null;
}

/** The sort choices on a phone, where the table headers are not visible. */
export const MOBILE_SORTS: readonly SortOption[] = [
	{ label: "Default order", sort: null },
	{
		label: "Revenue, highest first",
		sort: { field: "revenueTtm", direction: "desc" },
	},
	{
		label: "Revenue growth, highest first",
		sort: { field: "revenueGrowthTtm", direction: "desc" },
	},
	{
		label: "Operating margin, highest first",
		sort: { field: "operatingMarginTtm", direction: "desc" },
	},
	{
		label: "Free cash flow, highest first",
		sort: { field: "freeCashFlowTtm", direction: "desc" },
	},
	{
		label: "Net debt, lowest first",
		sort: { field: "netDebt", direction: "asc" },
	},
];

/** A stable id for a sort, used as the menu value, such as `revenueTtm:desc`. */
export function sortId(sort: SortConfig | null): string {
	return sort ? `${sort.field}:${sort.direction}` : "default";
}

/**
 * The choices of the sort menu for the sort in force. A sort set from a table
 * header that {@link MOBILE_SORTS} does not list joins the end as its own
 * choice, such as `Gross margin, lowest first`, so the menu never claims the
 * default order for a sorted list.
 */
export function sortMenuOptions(
	sortConfig: SortConfig | null,
): readonly SortOption[] {
	const listed = MOBILE_SORTS.some(
		(option) => sortId(option.sort) === sortId(sortConfig),
	);
	if (listed || sortConfig === null) return MOBILE_SORTS;
	return [
		...MOBILE_SORTS,
		{ label: describeSort(sortConfig), sort: sortConfig },
	];
}

function describeSort({ field, direction }: SortConfig): string {
	const column = NUMBER_COLUMNS.find((candidate) => candidate.field === field);
	const name = column?.label ?? field;
	return `${name}, ${direction === "asc" ? "lowest first" : "highest first"}`;
}

/** The rows, the filters, and the sort that the results show. `rows` is `null` while the data loads. */
export interface ResultsView {
	readonly rows: readonly ScreenerRow[] | null;
	readonly filters: FilterState;
	readonly sortConfig: SortConfig | null;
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
