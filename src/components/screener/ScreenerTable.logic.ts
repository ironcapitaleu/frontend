// The results table's columns and their groups, and how one cell reads. Kept
// apart from the component so the column data tests on its own.

import type { ScreenerRow } from "@/lib/screener/source";

import {
	CHANGE_TONE_CLASS,
	type ChangeTone,
	MISSING,
	MISSING_INK,
	changeTone,
	formatAmount,
	formatRatio,
	formatSignedRatio,
} from "./format";
import { fieldLabel, type NumericRowField } from "./screener.logic";

/** A sortable number column: its field, its labels, and how a cell reads. */
export interface NumberColumn {
	readonly field: NumericRowField;
	/** The name of the column outside the table, such as on a phone card. */
	readonly label: string;
	/** The column header. */
	readonly short: string;
	readonly format: (value: number) => string;
	/** The tone of a value. Only a column whose color follows the sign has one. */
	readonly toneOf?: (value: number) => ChangeTone;
}

/**
 * The default columns of DESIGN.md §7, "Columns", by field. The order of the
 * keys is the order of the table.
 */
export const COLUMNS = {
	revenueTtm: {
		field: "revenueTtm",
		label: fieldLabel("revenueTtm"),
		short: "Revenue",
		format: formatAmount,
	},
	revenueGrowthTtm: {
		field: "revenueGrowthTtm",
		label: fieldLabel("revenueGrowthTtm"),
		short: "Growth",
		format: formatSignedRatio,
		toneOf: (value) => changeTone(value * 100),
	},
	grossMarginTtm: {
		field: "grossMarginTtm",
		label: fieldLabel("grossMarginTtm"),
		short: "Gross margin",
		format: formatRatio,
	},
	operatingMarginTtm: {
		field: "operatingMarginTtm",
		label: fieldLabel("operatingMarginTtm"),
		short: "Op. margin",
		format: formatRatio,
	},
	netMarginTtm: {
		field: "netMarginTtm",
		label: fieldLabel("netMarginTtm"),
		short: "Net margin",
		format: formatRatio,
	},
	freeCashFlowTtm: {
		field: "freeCashFlowTtm",
		label: fieldLabel("freeCashFlowTtm"),
		short: "FCF",
		format: formatAmount,
		toneOf: changeTone,
	},
	freeCashFlowMarginTtm: {
		field: "freeCashFlowMarginTtm",
		label: fieldLabel("freeCashFlowMarginTtm"),
		short: "FCF margin",
		format: formatRatio,
	},
	netDebt: {
		field: "netDebt",
		label: fieldLabel("netDebt"),
		short: "Net debt",
		format: formatAmount,
	},
	sharesChange1y: {
		field: "sharesChange1y",
		label: fieldLabel("sharesChange1y"),
		short: "Shares, 1Y",
		format: formatSignedRatio,
	},
} as const satisfies Partial<Record<NumericRowField, NumberColumn>>;

/** The number columns of the table, from left to right. */
export const NUMBER_COLUMNS: readonly NumberColumn[] = Object.values(COLUMNS);

/** The width of the company column in px. */
const COMPANY_WIDTH = 248;

/** The width of each number column in px. The longest header and its arrow fit. */
const NUMBER_WIDTH = 105;

/**
 * The width in px below which the table scrolls sideways in its frame. It fits
 * a page of 1280 px beside a 15 px scrollbar: 1193 px between the margins.
 */
export const TABLE_MIN_WIDTH =
	COMPANY_WIDTH + NUMBER_COLUMNS.length * NUMBER_WIDTH;

/**
 * What sets a row apart, for the end of its company cell: the currency if it
 * is not the US dollar, and "stopped" with the year of the latest filing if
 * the company stopped filing. Returns `null` for any other row.
 */
export function companyNote(row: ScreenerRow): string | null {
	const stopped = row.active
		? null
		: `stopped ${row.latestFiled?.slice(0, 4) ?? ""}`.trim();
	const parts = [row.currency === "USD" ? null : row.currency, stopped].filter(
		(part) => part !== null,
	);
	return parts.length === 0 ? null : parts.join(" · ");
}

/**
 * The mono line under the company name on a phone card: the ticker and the
 * latest quarter end, such as `AAPL · 2026-09-26`. A row that is not active
 * names its latest filing in place of the quarter, such as
 * `ACME · Last filed 2024-02-02`. A missing part drops out, and a row without
 * both reads {@link MISSING}.
 */
export function companyDetail(row: ScreenerRow): string {
	const date =
		row.active || row.latestFiled === null
			? row.latestQuarterEnd
			: `Last filed ${row.latestFiled}`;
	const parts = [row.ticker, date].filter(
		(part): part is string => part !== null,
	);
	return parts.length === 0 ? MISSING : parts.join(" · ");
}

/** The text of the cell of `column` in `row`, or {@link MISSING} for `null`. */
export function cellText(column: NumberColumn, row: ScreenerRow): string {
	const value = row[column.field];
	return value === null ? MISSING : column.format(value);
}

/**
 * The ink class of the cell of `column` in `row`. A missing value is dimmed.
 * A column with a tone takes `positive` or `negative` by sign. Any other cell
 * returns `null` and keeps the `foreground` ink of the row.
 */
export function cellInk(column: NumberColumn, row: ScreenerRow): string | null {
	const value = row[column.field];
	if (value === null) return MISSING_INK;
	return column.toneOf ? CHANGE_TONE_CLASS[column.toneOf(value)] : null;
}

/**
 * The accessible name of the sort button of `column`. It holds the visible
 * header, so a reader who speaks the header text finds the button.
 */
export function headerName(column: NumberColumn): string {
	return column.label.toLowerCase().includes(column.short.toLowerCase())
		? column.label
		: `${column.short}, ${column.label}`;
}

/** Every column in the table: the company, then the numbers. */
export const COLUMN_COUNT = 1 + NUMBER_COLUMNS.length;
