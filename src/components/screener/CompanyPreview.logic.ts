// How one company stands against the active companies. DESIGN.md §7, "Company
// preview", part 2.

import type { ScreenerRow } from "@/lib/screener/source";

import {
	cellInk,
	cellText,
	DEFAULT_COLUMNS,
	type NumberColumn,
} from "./ScreenerTable.logic";
import { amountFormat } from "./format";
import {
	describeActiveFilters,
	comparableRows,
	fieldUnit,
	type FilterState,
	isInOtherCurrency,
	isMoney,
	type NumericRowField,
} from "./screener.logic";

/** One figure of a company, and how it compares with the active companies. */
export interface Standing {
	readonly field: NumericRowField;
	readonly label: string;
	/** The value as the reader reads it, or a dash. An amount carries its currency. */
	readonly text: string;
	/** The ink class of the value, as in the table, or `null` for `foreground`. */
	readonly ink: string | null;
	/** The share of companies that sit lower, or why there is none. */
	readonly note: string;
	/** The active filter of the figure, such as `≥ 30%`, or `null`. */
	readonly filter: string | null;
}

/**
 * One standing per default column of the table, from left to right. Money compares
 * with the companies in the currency of `row`.
 *
 * @param row the company of the preview
 * @param companies the companies to compare it with
 * @param filters the filters of the screener
 */
export function standingsOf(
	row: ScreenerRow,
	companies: readonly ScreenerRow[],
	filters: FilterState,
): Standing[] {
	const active = describeActiveFilters(filters);
	return DEFAULT_COLUMNS.map((column) => ({
		field: column.field,
		label: column.label,
		text: valueText(column, row),
		ink: cellInk(column, row),
		note: standingNote(companies, column.field, row),
		filter: active.find(({ field }) => field === column.field)?.value ?? null,
	}));
}

/**
 * The percentage of `companies` whose `field` is below `value`, rounded down.
 * Only the companies with a value count. Returns `null` if none has one.
 */
export function percentLower(
	companies: readonly ScreenerRow[],
	field: NumericRowField,
	value: number,
): number | null {
	let reporting = 0;
	let lower = 0;
	for (const company of companies) {
		const other = company[field];
		if (other === null) continue;
		reporting += 1;
		if (other < value) lower += 1;
	}
	// The product comes first, because `0.29 * 100` is just below 29.
	return reporting === 0 ? null : Math.floor((lower * 100) / reporting);
}

/** The place of a company in the results, and the companies next to it. */
export interface Place {
	/** The place from 1, in the order of the results. */
	readonly position: number;
	readonly total: number;
	/** The company before it. The first company leads to the last one. */
	readonly previous: ScreenerRow;
	/** The company after it. The last company leads to the first one. */
	readonly next: ScreenerRow;
}

/** The place of the company `cik` in `results`, or `null` if they do not hold it. */
export function placeIn(
	results: readonly ScreenerRow[],
	cik: string,
): Place | null {
	const index = results.findIndex((row) => row.cik === cik);
	if (index === -1) return null;
	const total = results.length;
	return {
		position: index + 1,
		total,
		previous: results[(index - 1 + total) % total],
		next: results[(index + 1) % total],
	};
}

/** The value as the table writes it. An amount also carries the symbol of its currency. */
function valueText(column: NumberColumn, row: ScreenerRow): string {
	const value = row[column.field];
	return value !== null && fieldUnit(column.field) === "amount"
		? amountFormat(row.currency)(value)
		: cellText(column, row);
}

/** The line under the name of a figure. */
function standingNote(
	companies: readonly ScreenerRow[],
	field: NumericRowField,
	row: ScreenerRow,
): string {
	const value = row[field];
	if (value === null) return "No value";
	const peers = comparableRows(companies, field, row.currency);
	if (
		isMoney(field) &&
		isInOtherCurrency(row) &&
		!peers.some((peer) => peer.cik !== row.cik && peer[field] !== null)
	)
		return `No other active ${row.currency} company reports it`;
	const lower = percentLower(peers, field, value);
	return lower === null
		? "No active company reports it"
		: `${lower}% sit lower`;
}
