// Pure filter, sort, and median logic over `ScreenerRow`, the row of `screener.json` of
// the gold files. DESIGN.md §7, "Filters", lists the filters.

import type { ScreenerRow } from "@/lib/screener/source";
import {
	type ColumnSort,
	type SortDirection,
	sortByNullable,
} from "@/lib/sort/sortByNullable";

/** The fields of {@link ScreenerRow} that hold a number or `null`. */
export type NumericRowField = {
	[K in keyof ScreenerRow]: ScreenerRow[K] extends number | null ? K : never;
}[keyof ScreenerRow];

/**
 * The filters of the screener. A numeric bound is in the unit of its field:
 * an amount in units of the row's currency, a ratio as a fraction (`0.2`
 * means 20%). An amount bound compares the amount as filed, whatever the
 * currency of the row. `null` means no bound. A `search` that is empty or
 * holds only spaces means no search, and spaces around the text are ignored.
 */
export interface FilterState {
	/** Text that the name or the ticker of a row contains, in any case. */
	search: string;
	revenueMin: number | null;
	revenueGrowthMin: number | null;
	grossMarginMin: number | null;
	operatingMarginMin: number | null;
	netMarginMin: number | null;
	freeCashFlowMarginMin: number | null;
	netDebtMax: number | null;
	sharesChange1yMax: number | null;
}

/** The fields of {@link FilterState} that hold a numeric bound. */
export type BoundField = Exclude<keyof FilterState, "search">;

export type { SortDirection } from "@/lib/sort/sortByNullable";

/** Which field the rows are sorted by, and in which direction. */
export type SortConfig = ColumnSort<NumericRowField>;

/** One active filter, worded for a chip or the "Why it matched" list. */
export interface FilterDescription {
	readonly field: keyof FilterState;
	/** The name of the filter in DESIGN.md §7, "Filters", such as `Net margin`. */
	readonly label: string;
	/** The bound as the reader reads it, such as `≥ 20%`, or the search text. */
	readonly value: string;
}

/** How one numeric filter bounds one field of {@link ScreenerRow}. */
interface BoundFilter {
	readonly field: BoundField;
	readonly label: string;
	readonly rowField: NumericRowField;
	readonly kind: "min" | "max";
	readonly unit: "amount" | "ratio";
}

/** The numeric filters, in the order of DESIGN.md §7, "Filters". */
const BOUND_FILTERS: readonly BoundFilter[] = [
	{
		field: "revenueMin",
		label: "Revenue",
		rowField: "revenueTtm",
		kind: "min",
		unit: "amount",
	},
	{
		field: "revenueGrowthMin",
		label: "Revenue growth",
		rowField: "revenueGrowthTtm",
		kind: "min",
		unit: "ratio",
	},
	{
		field: "grossMarginMin",
		label: "Gross margin",
		rowField: "grossMarginTtm",
		kind: "min",
		unit: "ratio",
	},
	{
		field: "operatingMarginMin",
		label: "Operating margin",
		rowField: "operatingMarginTtm",
		kind: "min",
		unit: "ratio",
	},
	{
		field: "netMarginMin",
		label: "Net margin",
		rowField: "netMarginTtm",
		kind: "min",
		unit: "ratio",
	},
	{
		field: "freeCashFlowMarginMin",
		label: "FCF margin",
		rowField: "freeCashFlowMarginTtm",
		kind: "min",
		unit: "ratio",
	},
	{
		field: "netDebtMax",
		label: "Net debt",
		rowField: "netDebt",
		kind: "max",
		unit: "amount",
	},
	{
		field: "sharesChange1yMax",
		label: "Common shares, 1Y change",
		rowField: "sharesChange1y",
		kind: "max",
		unit: "ratio",
	},
];

/** A filter state with no search and no bound: the screener's default. */
export const EMPTY_FILTERS: FilterState = {
	search: "",
	revenueMin: null,
	revenueGrowthMin: null,
	grossMarginMin: null,
	operatingMarginMin: null,
	netMarginMin: null,
	freeCashFlowMarginMin: null,
	netDebtMax: null,
	sharesChange1yMax: null,
};

/** Formats the size of a ratio bound in percent, such as `15.5`. */
const PERCENT_FORMAT = new Intl.NumberFormat("en-US", {
	maximumFractionDigits: 1,
});

/** Formats the size of an amount bound in short form, such as `1.5B`. */
const AMOUNT_FORMAT = new Intl.NumberFormat("en-US", {
	notation: "compact",
	maximumFractionDigits: 1,
});

/**
 * Returns the rows that the screener shows before any filter, in input order:
 * the active rows, or every row when `includeStoppedFilers` is on. DESIGN.md
 * §7, "Companies the Screener Shows", holds the rule.
 *
 * @param rows the rows of the file, not mutated
 * @param includeStoppedFilers whether the rows of companies that stopped filing stay
 */
export function companiesShown(
	rows: readonly ScreenerRow[],
	includeStoppedFilers: boolean,
): readonly ScreenerRow[] {
	return includeStoppedFilers ? rows : rows.filter((row) => row.active);
}

/**
 * Returns `true` when some row of the file stopped filing, so the switch
 * "Include companies that stopped filing" has rows to add. Every row of a
 * file of version 2 is active, so it gives `false`.
 *
 * @param rows the rows of the file
 */
export function hasStoppedFilers(rows: readonly ScreenerRow[]): boolean {
	return rows.some((row) => !row.active);
}

/**
 * Returns the rows that match the search and every active bound, in input
 * order. An active bound excludes a row whose value is `null`. A bound is
 * inclusive: a row whose value equals the bound stays.
 *
 * @param rows the rows to filter, not mutated
 * @param filters the filters to apply
 */
export function filterRows(
	rows: readonly ScreenerRow[],
	filters: FilterState,
): ScreenerRow[] {
	const query = filters.search.trim().toLowerCase();
	return rows.filter(
		(row) =>
			matchesSearch(row, query) &&
			BOUND_FILTERS.every((filter) =>
				isWithinBound(row[filter.rowField], filter, filters[filter.field]),
			),
	);
}

/**
 * Returns the rows ordered by `field` in `direction`. A row whose value is
 * `null` sorts last in both directions. Rows with equal values keep their
 * input order.
 *
 * @param rows the rows to order, not mutated
 * @param field the field to sort by
 * @param direction ascending or descending
 */
export function sortRows(
	rows: readonly ScreenerRow[],
	field: NumericRowField,
	direction: SortDirection,
): ScreenerRow[] {
	return sortByNullable(rows, (row) => row[field], direction);
}

/** The sort of the screener when the page opens: the largest revenue first. */
export const DEFAULT_SORT: SortConfig = {
	field: "revenueTtm",
	direction: "desc",
};

/**
 * The sort after the reader activates the header of `field`. A new field
 * sorts from the largest value down, and each further activation reverses the
 * order.
 */
export function nextSortConfig(
	previous: SortConfig,
	field: NumericRowField,
): SortConfig {
	const reversed = previous.field === field && previous.direction === "desc";
	return { field, direction: reversed ? "asc" : "desc" };
}

/**
 * The median of the finite numbers in `values`, ignoring `null` and `NaN`
 * entries. Returns `null` when no number is left, so a caller renders a dash
 * instead of a misleading zero.
 */
export function median(values: readonly (number | null)[]): number | null {
	const sorted = values
		.filter(
			(value): value is number => value !== null && Number.isFinite(value),
		)
		.sort((a, b) => a - b);
	if (sorted.length === 0) return null;
	const middle = Math.floor(sorted.length / 2);
	return sorted.length % 2 === 1
		? sorted[middle]
		: (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Names each active filter as DESIGN.md §7, "Filters", names it, in the order
 * of that table. A ratio bound reads as a percentage, such as `≥ 20%`. An
 * amount bound reads in short form, such as `≤ 1.5B`.
 */
export function describeActiveFilters(
	filters: FilterState,
): FilterDescription[] {
	const query = filters.search.trim();
	const search: FilterDescription[] =
		query === "" ? [] : [{ field: "search", label: "Search", value: query }];
	const bounds = BOUND_FILTERS.flatMap((filter) => {
		const bound = filters[filter.field];
		if (bound === null) return [];
		const sign = filter.kind === "min" ? "≥" : "≤";
		return [
			{
				field: filter.field,
				label: filter.label,
				value: `${sign} ${formatBound(bound, filter.unit)}`,
			},
		];
	});
	return [...search, ...bounds];
}

/** The field of {@link ScreenerRow} that the filter of `field` bounds. */
export function boundRowField(field: BoundField): NumericRowField {
	const filter = BOUND_FILTERS.find((candidate) => candidate.field === field);
	if (filter === undefined) throw new RangeError(`No filter bounds ${field}`);
	return filter.rowField;
}

/** Whether the name or the ticker of `row` contains the lower-case `query`. */
function matchesSearch(row: ScreenerRow, query: string): boolean {
	return (
		row.name.toLowerCase().includes(query) ||
		(row.ticker?.toLowerCase().includes(query) ?? false)
	);
}

/** Whether `value` meets `bound`. A `null` bound is inactive and keeps every value. */
function isWithinBound(
	value: number | null,
	filter: BoundFilter,
	bound: number | null,
): boolean {
	if (bound === null) return true;
	if (value === null) return false;
	return filter.kind === "min" ? value >= bound : value <= bound;
}

/**
 * A bound in short form with a true minus: `20%`, `−2%`, `1.5B`, or `−500M`.
 * A bound that rounds to 0 has no sign.
 */
function formatBound(bound: number, unit: BoundFilter["unit"]): string {
	const size =
		unit === "ratio"
			? `${PERCENT_FORMAT.format(Math.abs(bound) * 100)}%`
			: AMOUNT_FORMAT.format(Math.abs(bound));
	const roundsToZero = size === "0" || size === "0%";
	return bound < 0 && !roundsToZero ? `−${size}` : size;
}

/** The filters with the filter of `field` back at its empty value, as when the reader removes its chip. */
export function clearFilter(
	filters: FilterState,
	field: keyof FilterState,
): FilterState {
	return { ...filters, [field]: EMPTY_FILTERS[field] };
}
