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
 * A range of one numeric field, in the unit of the field: an amount in
 * US dollars, a share count in shares, a ratio as a fraction (`0.2`
 * means 20%). Both ends are inclusive, and `null` leaves an end open.
 */
export interface Range {
	readonly min: number | null;
	readonly max: number | null;
}

/** A range with two open ends, which removes a filter. */
export const OPEN_RANGE: Range = { min: null, max: null };

/**
 * The filters of the screener. A range on money keeps rows in US dollars only. A
 * `search` that is empty or holds only spaces means no search, and spaces around
 * the text are ignored.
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

/** What the rows can be sorted by: the name of the company, or a numeric field. */
export type SortField = "name" | NumericRowField;

/** Which field the rows are sorted by, and in which direction. */
export type SortConfig = ColumnSort<SortField>;

/** One active filter, in words. */
export interface FilterDescription {
	readonly field: FilterKey;
	/** The name of the filter, such as `Net margin`. */
	readonly label: string;
	/** The range as the reader reads it, such as `≥ 20%` or `1B to 10B`, or the search text. */
	readonly value: string;
}

/** Whether a field holds an amount, or a ratio as a fraction. */
export type FieldUnit = "amount" | "ratio";

/** The name of a numeric field, and whether it holds an amount or a ratio. */
interface FieldSpec {
	readonly label: string;
	readonly unit: FieldUnit;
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

/** The currency in which the table sorts, filters, and counts amounts of money. */
const TABLE_CURRENCY = "USD";

/** Whether a field holds money. A share count is an amount, but not money. */
export function isMoney(field: NumericRowField): boolean {
	return FIELDS[field].unit === "amount" && field !== "sharesOutstanding";
}

/** Whether `row` reports in a currency other than US dollars. */
export function isInOtherCurrency(row: ScreenerRow): boolean {
	return row.currency !== TABLE_CURRENCY;
}

/**
 * Returns the rows whose values of `field` compare with each other. For money,
 * these are the rows in `currency`. For any other field, it is `rows` itself.
 *
 * @param rows the rows to choose from, not mutated
 * @param field the field to compare
 * @param currency the ISO 4217 code of the currency to compare in
 */
export function comparableRows(
	rows: readonly ScreenerRow[],
	field: NumericRowField,
	currency: string = TABLE_CURRENCY,
): readonly ScreenerRow[] {
	return isMoney(field)
		? rows.filter((row) => row.currency === currency)
		: rows;
}

/**
 * The value of `field` in `row`, if the table can compare it: `null` for a
 * missing value, and for money in a currency other than US dollars.
 */
export function comparableValue(
	row: ScreenerRow,
	field: NumericRowField,
): number | null {
	return isMoney(field) && isInOtherCurrency(row) ? null : row[field];
}

/** Every numeric field, in the order of the columns. */
export const FIELD_ORDER = Object.keys(FIELDS) as readonly NumericRowField[];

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
 * range excludes a row whose value is `null`, and a range on money excludes a row
 * in a currency other than US dollars. Both ends are inclusive: a row whose value
 * equals an end stays.
 *
 * @param rows the rows to filter, not mutated
 * @param filters the filters to apply
 */
export function filterRows(
	rows: readonly ScreenerRow[],
	filters: FilterState,
): ScreenerRow[] {
	const query = normalizedQuery(filters);
	const ranges = activeRanges(filters);
	return rows.filter(
		(row) =>
			matchesSearch(row, query) &&
			ranges.every(([field, range]) =>
				isWithin(comparableValue(row, field), range),
			),
	);
}

/**
 * Counts the rows that {@link filterRows} drops only because a value is
 * missing: each value the row has meets its range, and at least one is `null`. If a
 * range is on money, a row in a currency other than US dollars does not count,
 * because a value does not bring it back.
 *
 * @param rows the rows to count in
 * @param filters the filters to apply
 */
export function countLeftOut(
	rows: readonly ScreenerRow[],
	filters: FilterState,
): number {
	const query = normalizedQuery(filters);
	const ranges = activeRanges(filters);
	return rows.filter(
		(row) =>
			matchesSearch(row, query) &&
			!(isInOtherCurrency(row) && ranges.some(([field]) => isMoney(field))) &&
			ranges.some(([field]) => row[field] === null) &&
			ranges.every(
				([field, range]) => row[field] === null || isWithin(row[field], range),
			),
	).length;
}

/**
 * Counts the rows that {@link filterRows} drops only because their money is in a
 * currency other than US dollars. Such a row meets every range on another
 * field. A row that also lacks a value does not count.
 *
 * @param rows the rows to count in
 * @param filters the filters to apply
 */
export function countOtherCurrency(
	rows: readonly ScreenerRow[],
	filters: FilterState,
): number {
	const query = normalizedQuery(filters);
	const ranges = activeRanges(filters);
	return rows.filter(
		(row) =>
			isInOtherCurrency(row) &&
			matchesSearch(row, query) &&
			ranges.some(([field]) => isMoney(field)) &&
			ranges.every(([field, range]) =>
				isMoney(field) ? row[field] !== null : isWithin(row[field], range),
			),
	).length;
}

/** Compares two names without case, and reads digits as numbers, so `Unit 2` precedes `Unit 10`. */
const NAME_ORDER = new Intl.Collator("en", {
	numeric: true,
	sensitivity: "base",
});

/**
 * Returns the rows ordered by `field` in `direction`. For `name`, ascending
 * means A to Z, and a name that starts with a digit precedes the letters. A
 * row whose value is `null` sorts last in both directions. Rows with equal
 * values keep their input order.
 *
 * Money in different currencies has no order. So for a field with money, the
 * rows in US dollars come first in both directions, including those without a value.
 * The rows of each other currency follow as a group, by the code of the currency.
 *
 * @param rows the rows to order, not mutated
 * @param field the field to sort by
 * @param direction ascending or descending
 */
export function sortRows(
	rows: readonly ScreenerRow[],
	field: SortField,
	direction: SortDirection,
): ScreenerRow[] {
	if (field === "name") {
		const sign = direction === "asc" ? 1 : -1;
		return [...rows].sort((a, b) => sign * NAME_ORDER.compare(a.name, b.name));
	}
	if (!isMoney(field)) {
		return sortByNullable(rows, (row) => row[field], direction);
	}
	const others = new Set(
		rows.filter(isInOtherCurrency).map(({ currency }) => currency),
	);
	return [TABLE_CURRENCY, ...[...others].sort()].flatMap((currency) =>
		sortByNullable(
			comparableRows(rows, field, currency),
			(row) => row[field],
			direction,
		),
	);
}

/**
 * The sort of the screener when the page opens: the names from A to Z. This
 * order favors no company by size or by result.
 */
export const DEFAULT_SORT: SortConfig = { field: "name", direction: "asc" };

/**
 * The sort after the reader activates the header of `field`. A new number
 * field sorts from the largest value down, and the names sort from A to Z.
 * Each further activation reverses the order.
 */
export function nextSortConfig(
	previous: SortConfig,
	field: SortField,
): SortConfig {
	const first = field === "name" ? "asc" : "desc";
	const second = first === "asc" ? "desc" : "asc";
	const isFirst = previous.field === field && previous.direction === first;
	return { field, direction: isFirst ? second : first };
}

/**
 * The median of the finite numbers in `values`, ignoring `null` and `NaN`
 * entries. Returns `null` when no number is left, so a caller renders a dash
 * instead of a misleading zero.
 */
export function median(values: readonly (number | null)[]): number | null {
	// A typed array sorts numbers without a call per pair, so a drag stays smooth.
	const sorted = Float64Array.from(
		values.filter(
			(value): value is number => value !== null && Number.isFinite(value),
		),
	).sort();
	if (sorted.length === 0) return null;
	const middle = Math.floor(sorted.length / 2);
	return sorted.length % 2 === 1
		? sorted[middle]
		: (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Names each active filter, the search first and then the ranges in the order
 * of the columns. A ratio reads as a percentage and an amount in short form.
 * One end reads as `≥ 20%` or `≤ 1.5B`, and two ends read as `1B to 10B`. Two
 * equal ends read as `1B`, and two different ends that read the same read as
 * `about 1B`.
 */
export function describeActiveFilters(
	filters: FilterState,
): FilterDescription[] {
	const query = filters.search.trim();
	const search: FilterDescription[] =
		query === "" ? [] : [{ field: "search", label: "Search", value: query }];
	const ranges = activeRanges(filters).map(([field, range]) => ({
		field,
		label: fieldLabel(field),
		value: formatRange(range, FIELDS[field].unit),
	}));
	return [...search, ...ranges];
}

/** Counts the active filters. The companies that stopped filing count as one. */
export function countActiveFilters(
	filters: FilterState,
	includeStoppedFilers: boolean,
): number {
	return describeActiveFilters(filters).length + (includeStoppedFilers ? 1 : 0);
}

/**
 * The active filters whose removal brings companies back, each with the number
 * it brings back. If every company fails two filters or more, the list is empty.
 *
 * @param rows the companies that the screener shows, before any filter
 * @param filters filters that no row matches
 */
export function waysBack(
	rows: readonly ScreenerRow[],
	filters: FilterState,
): (FilterDescription & { readonly count: number })[] {
	return describeActiveFilters(filters)
		.map((filter) => ({
			...filter,
			count: filterRows(rows, clearFilter(filters, filter.field)).length,
		}))
		.filter((way) => way.count > 0);
}

/** The name of a numeric field, such as `Net margin`. */
export function fieldLabel(field: NumericRowField): string {
	return FIELDS[field].label;
}

/** Whether a numeric field holds an amount or a ratio. */
export function fieldUnit(field: NumericRowField): FieldUnit {
	return FIELDS[field].unit;
}

/**
 * The filters with `range` on `field`. A range with two open ends removes the
 * filter. If the minimum is above the maximum, the two ends swap. Pass both
 * ends only when the reader is done with them. A new minimum beside the old
 * maximum also swaps, and the reader then gets a range they did not ask for.
 */
export function setRange(
	filters: FilterState,
	field: NumericRowField,
	range: Range,
): FilterState {
	const { [field]: _previous, ...others } = filters.ranges;
	return {
		...filters,
		ranges: isOpen(range) ? others : { ...others, [field]: ordered(range) },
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

/** The fields whose range has an end, each with its range, in the order of the columns. */
function activeRanges(filters: FilterState): [NumericRowField, Range][] {
	return FIELD_ORDER.flatMap((field): [NumericRowField, Range][] => {
		const range = filters.ranges[field];
		return range === undefined || isOpen(range) ? [] : [[field, range]];
	});
}

/** Whether the name or the ticker of `row` contains the lower-case `query`. */
function matchesSearch(row: ScreenerRow, query: string): boolean {
	return row.name.toLowerCase().includes(query) || tickerHolds(row, query);
}

/**
 * Whether the ticker of `row` contains `query`, in any case. A dot reads as a
 * dash, because SEC writes a share class as `BRK-B`.
 */
function tickerHolds(row: ScreenerRow, query: string): boolean {
	const ticker = query.toLowerCase().replaceAll(".", "-");
	return row.ticker?.toLowerCase().includes(ticker) ?? false;
}

/** Whether `range` has no end, so it filters nothing. */
function isOpen({ min, max }: Range): boolean {
	return min === null && max === null;
}

/** The range with its lower end first. */
function ordered({ min, max }: Range): Range {
	return min !== null && max !== null && min > max
		? { min: max, max: min }
		: { min, max };
}

/** Whether `value` lies in `range`. A missing value lies in no range. */
function isWithin(value: number | null, { min, max }: Range): boolean {
	return (
		value !== null &&
		(min === null || value >= min) &&
		(max === null || value <= max)
	);
}

/**
 * A range with an end, in words: `≥ 20%`, `≤ 0`, `1B to 10B`, `1B` for two
 * equal ends, or `about 1B` for two different ends that read the same.
 */
function formatRange({ min, max }: Range, unit: FieldUnit): string {
	const from = min === null ? null : formatBound(min, unit);
	const to = max === null ? null : formatBound(max, unit);
	if (from === null) return `≤ ${to}`;
	if (to === null) return `≥ ${from}`;
	if (min === max) return from;
	return from === to ? `about ${from}` : `${from} to ${to}`;
}

/**
 * A bound in short form with a true minus: `20%`, `−2%`, `1.5B`, or `−500M`.
 * A bound that rounds to 0 has no sign.
 */
export function formatBound(bound: number, unit: FieldUnit): string {
	const size =
		unit === "ratio"
			? `${PERCENT_FORMAT.format(Math.abs(bound) * 100)}%`
			: AMOUNT_FORMAT.format(Math.abs(bound));
	const roundsToZero = size === "0" || size === "0%";
	return bound < 0 && !roundsToZero ? `−${size}` : size;
}
