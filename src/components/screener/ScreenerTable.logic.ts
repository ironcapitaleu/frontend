// The results table's columns, and how one cell reads. Kept apart from the
// component so the column data tests on its own.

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
import {
	fieldLabel,
	type NumericRowField,
	type SortField,
} from "./screener.logic";

/** A sortable number column: its field, its labels, and how a cell reads. */
export interface NumberColumn {
	readonly field: NumericRowField;
	/** The name of the column outside the table, such as in the preview. */
	readonly label: string;
	/** The column header. */
	readonly short: string;
	readonly format: (value: number) => string;
	/** The tone of a value. Only a column whose color follows the sign has one. */
	readonly toneOf?: (value: number) => ChangeTone;
}

/**
 * The number columns of DESIGN.md §7, "Columns", by field. The order of the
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
	netIncomeTtm: {
		field: "netIncomeTtm",
		label: fieldLabel("netIncomeTtm"),
		short: "Net income",
		format: formatAmount,
	},
	researchDevelopmentShareTtm: {
		field: "researchDevelopmentShareTtm",
		label: fieldLabel("researchDevelopmentShareTtm"),
		short: "R&D share",
		format: formatRatio,
	},
	cashAndInvestments: {
		field: "cashAndInvestments",
		label: fieldLabel("cashAndInvestments"),
		short: "Cash & inv.",
		format: formatAmount,
	},
	longTermDebt: {
		field: "longTermDebt",
		label: fieldLabel("longTermDebt"),
		short: "LT debt",
		format: formatAmount,
	},
	equity: {
		field: "equity",
		label: fieldLabel("equity"),
		short: "Equity",
		format: formatAmount,
	},
	sharesOutstanding: {
		field: "sharesOutstanding",
		label: fieldLabel("sharesOutstanding"),
		short: "Shares",
		format: formatAmount,
	},
} as const satisfies Record<NumericRowField, NumberColumn>;

/** Every number column that the table can show, from left to right. */
export const ALL_COLUMNS: readonly NumberColumn[] = Object.values(COLUMNS);

/** The number columns that show until the reader changes the set, from left to right. */
export const DEFAULT_COLUMNS: readonly NumberColumn[] = [
	COLUMNS.revenueTtm,
	COLUMNS.revenueGrowthTtm,
	COLUMNS.grossMarginTtm,
	COLUMNS.operatingMarginTtm,
	COLUMNS.netMarginTtm,
	COLUMNS.freeCashFlowTtm,
	COLUMNS.freeCashFlowMarginTtm,
	COLUMNS.netDebt,
	COLUMNS.sharesChange1y,
];

/** The columns of `fields`, each one once, in the order of {@link ALL_COLUMNS}. */
export function columnsOf(
	fields: readonly NumericRowField[],
): readonly NumberColumn[] {
	return ALL_COLUMNS.filter((column) => fields.includes(column.field));
}

/**
 * The columns after the reader turns the column of `field` on or off. A column
 * that joins takes its place in the order of {@link ALL_COLUMNS}.
 */
export function toggleColumn(
	columns: readonly NumberColumn[],
	field: NumericRowField,
): readonly NumberColumn[] {
	return ALL_COLUMNS.filter(
		(column) => columns.includes(column) !== (column.field === field),
	);
}

/**
 * The columns after the phone list or a saved screen sorts by `field`. A hidden
 * column joins, so the table shows the column that sorts it once the screen is wide again.
 */
export function showSortedColumn(
	columns: readonly NumberColumn[],
	field: SortField,
): readonly NumberColumn[] {
	return ALL_COLUMNS.filter(
		(column) => columns.includes(column) || column.field === field,
	);
}

/** The width of the company column in px. */
const COMPANY_WIDTH = 248;

/** The width of each number column in px. The longest header and its arrow fit. */
const NUMBER_WIDTH = 105;

/** The fewest number columns that share the width. Fewer than these leave the rest to the company. */
const LEAST_SHARED_COLUMNS = 4;

/** The room beside the table in px: two page margins of 36 px and a 15 px scrollbar. */
const PAGE_ROOM = 87;

/** The widest table in px that the page holds: its cap of 90rem without two margins of 36 px. */
const WIDEST_TABLE = 1548;

/** The widths in px and percent that the table takes for its number columns. */
export interface TableWidths {
	/** The width of the table in px below which it scrolls sideways in its frame. */
	readonly table: number;
	/** The width of the screen in px that holds the table, two page margins, and a scrollbar. */
	readonly screen: number;
	/** `false` if the table is wider than the page gets on any screen. */
	readonly fitsPage: boolean;
	/** The share of the table in percent that one number column takes. */
	readonly numberShare: number;
}

/**
 * The widths of a table with `count` number columns. The nine default columns
 * fit a screen of 1280 px.
 */
export function tableWidths(count: number): TableWidths {
	const table =
		COMPANY_WIDTH + Math.max(count, LEAST_SHARED_COLUMNS) * NUMBER_WIDTH;
	return {
		table,
		screen: table + PAGE_ROOM,
		fitsPage: table <= WIDEST_TABLE,
		numberShare: (NUMBER_WIDTH / table) * 100,
	};
}

/**
 * What sets a row apart, for the end of its name: the currency if it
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
