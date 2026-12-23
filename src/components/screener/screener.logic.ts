// Pure filter, sort, and median logic over `ScreenerRow`, the row of `screener.json` of
// the gold files. DESIGN.md §7, "Filters", holds the rules.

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
 * A range of one numeric field, in the unit of the field: an amount in units
 * of the row's currency, a ratio as a fraction (`0.2` means 20%). Both ends
 * are inclusive, and `null` leaves an end open.
 */
export interface Range {
	readonly min: number | null;
	readonly max: number | null;
}

/**
 * The filters of the screener. An amount compares as filed, whatever the
 * currency of the row. A `search` that is empty or holds only spaces means no
 * search, and spaces around the text are ignored.
 */
export interface FilterState {
	/** Text that the name or the ticker of a row contains, in any case. */
	readonly search: string;
	/** The range of each field with a filter. A field without an entry has none. */
	readonly ranges: Readonly<Partial<Record<NumericRowField, Range>>>;
}

/** What a filter reads: a numeric field, or the name and ticker for a search. */
export type FilterKey = "search" | NumericRowField;

export type { SortDirection } from "@/lib/sort/sortByNullable";

/** Which field the rows are sorted by, and in which direction. */
export type SortConfig = ColumnSort<NumericRowField>;

/** One active filter, worded for a chip or the "Why it matched" list. */
export interface FilterDescription {
	readonly field: FilterKey;
	/** The name of the filter, such as `Net margin`. */
	readonly label: string;
	/** The range as the reader reads it, such as `≥ 20%` or `1B to 10B`, or the search text. */
	readonly value: string;
}

/** The name of a numeric field, and whether it holds an amount or a ratio. */
interface FieldSpec {
	readonly label: string;
	readonly unit: "amount" | "ratio";
}

/** Every numeric field, in the order of DESIGN.md §7, "Columns". */
const FIELDS: Readonly<Record<NumericRowField, FieldSpec>> = {
	revenueTtm: { label: "Revenue", unit: "amount" },
	revenueGrowthTtm: { label: "Revenue growth", unit: "ratio" },
	grossMarginTtm: { label: "Gross margin", unit: "ratio" },
	operatingMarginTtm: { label: "Operating margin", unit: "ratio" },
	netMarginTtm: { label: "Net margin", unit: "ratio" },
	freeCashFlowTtm: { label: "Free cash flow", unit: "amount" },
	freeCashFlowMarginTtm: { label: "FCF margin", unit: "ratio" },
	netDebt: { label: "Net debt", unit: "amount" },
	sharesChange1y: { label: "Common shares, 1Y change", unit: "ratio" },
	netIncomeTtm: { label: "Net income", unit: "amount" },
	researchDevelopmentShareTtm: { label: "R&D share", unit: "ratio" },
	cashAndInvestments: { label: "Cash and investments", unit: "amount" },
	longTermDebt: { label: "Long-term debt", unit: "amount" },
	equity: { label: "Equity", unit: "amount" },
	sharesOutstanding: { label: "Common shares outstanding", unit: "amount" },
};

/** The keys of {@link FIELDS}, in order. */
const FIELD_ORDER = Object.keys(FIELDS) as readonly NumericRowField[];

/** A filter state with no search and no range: the screener's default. */
export const EMPTY_FILTERS: FilterState = { search: "", ranges: {} };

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
 * Returns the rows that match the search and every range, in input order. A
 * range excludes a row whose value is `null`. Both ends are inclusive: a row
 * whose value equals an end stays.
 *
 * @param rows the rows to filter, not mutated
 * @param filters the filters to apply
 */
export function filterRows(
	rows: readonly ScreenerRow[],
	filters: FilterState,
): ScreenerRow[] {
	const query = normalizedQuery(filters);
	const fields = activeFields(filters);
	return rows.filter(
		(row) =>
			matchesSearch(row, query) &&
			fields.every((field) => isWithin(row[field], filters.ranges[field])),
	);
}

/**
 * Counts the rows that {@link filterRows} drops only because a value is
 * missing: each value the row has meets its range, and at least one is `null`.
 *
 * @param rows the rows to count in
 * @param filters the filters to apply
 */
export function countLeftOut(
	rows: readonly ScreenerRow[],
	filters: FilterState,
): number {
	const query = normalizedQuery(filters);
	const fields = activeFields(filters);
	return rows.filter(
		(row) =>
			matchesSearch(row, query) &&
			fields.some((field) => row[field] === null) &&
			fields.every(
				(field) =>
					row[field] === null || isWithin(row[field], filters.ranges[field]),
			),
	).length;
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

/**
 * The sort after the reader activates the header of `field`. A new field
 * sorts ascending, a second activation sorts descending, and a third removes
 * the sort.
 */
export function nextSortConfig(
	previous: SortConfig | null,
	field: NumericRowField,
): SortConfig | null {
	if (!previous || previous.field !== field) return { field, direction: "asc" };
	if (previous.direction === "asc") return { field, direction: "desc" };
	return null;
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
 * Names each active filter, the search first and then the ranges in the order
 * of the columns. A ratio reads as a percentage and an amount in short form.
 * One end reads as `≥ 20%` or `≤ 1.5B`, and two ends read as `1B to 10B`.
 */
export function describeActiveFilters(
	filters: FilterState,
): FilterDescription[] {
	const query = filters.search.trim();
	const search: FilterDescription[] =
		query === "" ? [] : [{ field: "search", label: "Search", value: query }];
	const ranges = activeFields(filters).map((field) => ({
		field,
		label: FIELDS[field].label,
		value: formatRange(filters.ranges[field], FIELDS[field].unit),
	}));
	return [...search, ...ranges];
}

/** The filters with `range` on `field`. A range with two open ends removes the filter. */
export function setRange(
	filters: FilterState,
	field: NumericRowField,
	range: Range,
): FilterState {
	const { [field]: _previous, ...others } = filters.ranges;
	return {
		...filters,
		ranges: isOpen(range) ? others : { ...others, [field]: range },
	};
}

/** The filters without the filter of `field`, as when the reader removes its chip. */
export function clearFilter(
	filters: FilterState,
	field: FilterKey,
): FilterState {
	return field === "search"
		? { ...filters, search: "" }
		: setRange(filters, field, { min: null, max: null });
}

/** The search text without spaces around it, in lower case. */
function normalizedQuery(filters: FilterState): string {
	return filters.search.trim().toLowerCase();
}

/** The fields whose range has an end, in the order of the columns. */
function activeFields(filters: FilterState): NumericRowField[] {
	return FIELD_ORDER.filter((field) => !isOpen(filters.ranges[field]));
}

/** Whether the name or the ticker of `row` contains the lower-case `query`. */
function matchesSearch(row: ScreenerRow, query: string): boolean {
	return (
		row.name.toLowerCase().includes(query) ||
		(row.ticker?.toLowerCase().includes(query) ?? false)
	);
}

/** Whether `range` has no end, so it filters nothing. */
function isOpen(range: Range | undefined): boolean {
	return range === undefined || (range.min === null && range.max === null);
}

/** Whether `value` lies in `range`. A missing value lies in no range. */
function isWithin(value: number | null, range: Range | undefined): boolean {
	if (range === undefined) return true;
	return (
		value !== null &&
		(range.min === null || value >= range.min) &&
		(range.max === null || value <= range.max)
	);
}

/** A range in words: `≥ 20%`, `≤ 0`, or `1B to 10B`. */
function formatRange(
	range: Range | undefined,
	unit: FieldSpec["unit"],
): string {
	const { min = null, max = null } = range ?? {};
	if (min !== null && max !== null) {
		return `${formatBound(min, unit)} to ${formatBound(max, unit)}`;
	}
	if (min !== null) return `≥ ${formatBound(min, unit)}`;
	return max === null ? "" : `≤ ${formatBound(max, unit)}`;
}

/**
 * A bound in short form with a true minus: `20%`, `−2%`, `1.5B`, or `−500M`.
 * A bound that rounds to 0 has no sign.
 */
function formatBound(bound: number, unit: FieldSpec["unit"]): string {
	const size =
		unit === "ratio"
			? `${PERCENT_FORMAT.format(Math.abs(bound) * 100)}%`
			: AMOUNT_FORMAT.format(Math.abs(bound));
	const roundsToZero = size === "0" || size === "0%";
	return bound < 0 && !roundsToZero ? `−${size}` : size;
}
