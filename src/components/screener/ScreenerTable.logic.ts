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
	/** The column header, read under the label of its group. */
	readonly short: string;
	/**
	 * Names the column group that starts at this column. The column draws a
	 * hairline on its left, and the group runs until the next named column.
	 */
	readonly group?: string;
	/** The column width in px, for the fixed table layout. */
	readonly width: number;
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
		group: "Size and growth",
		width: 84,
		format: formatAmount,
	},
	revenueGrowthTtm: {
		field: "revenueGrowthTtm",
		label: fieldLabel("revenueGrowthTtm"),
		short: "Growth",
		width: 76,
		format: formatSignedRatio,
		toneOf: (value) => changeTone(value * 100),
	},
	grossMarginTtm: {
		field: "grossMarginTtm",
		label: fieldLabel("grossMarginTtm"),
		short: "Gross",
		group: "Margins",
		width: 72,
		format: formatRatio,
	},
	operatingMarginTtm: {
		field: "operatingMarginTtm",
		label: fieldLabel("operatingMarginTtm"),
		short: "Operating",
		width: 88,
		format: formatRatio,
	},
	netMarginTtm: {
		field: "netMarginTtm",
		label: fieldLabel("netMarginTtm"),
		short: "Net",
		width: 68,
		format: formatRatio,
	},
	freeCashFlowTtm: {
		field: "freeCashFlowTtm",
		label: fieldLabel("freeCashFlowTtm"),
		short: "FCF",
		group: "Cash flow",
		width: 80,
		format: formatAmount,
		toneOf: changeTone,
	},
	freeCashFlowMarginTtm: {
		field: "freeCashFlowMarginTtm",
		label: fieldLabel("freeCashFlowMarginTtm"),
		short: "FCF margin",
		width: 96,
		format: formatRatio,
	},
	netDebt: {
		field: "netDebt",
		label: fieldLabel("netDebt"),
		short: "Net debt",
		group: "Balance sheet",
		width: 88,
		format: formatAmount,
	},
	sharesChange1y: {
		field: "sharesChange1y",
		label: fieldLabel("sharesChange1y"),
		short: "1Y change",
		group: "Common shares",
		width: 92,
		format: formatSignedRatio,
	},
} as const satisfies Partial<Record<NumericRowField, NumberColumn>>;

/** The number columns of the table, from left to right. */
export const NUMBER_COLUMNS: readonly NumberColumn[] = Object.values(COLUMNS);

/**
 * The mono line under the company name: the ticker and the latest quarter
 * end, such as `AAPL · 2026-09-26`. A row that is not active names its latest
 * filing in place of the quarter, such as `ACME · Last filed 2024-02-02`. A
 * missing part drops out, and a row without both reads {@link MISSING}.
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

/** The columns before the number columns: the company. */
export const LEADING_COLUMNS = 1;

/** Every column in the table. */
export const COLUMN_COUNT = LEADING_COLUMNS + NUMBER_COLUMNS.length;

/** One cell of the group header row: a label and how many columns it spans. */
export interface ColumnGroup {
	readonly label: string;
	readonly span: number;
}

/**
 * The group header row: a label and how many columns it spans. It derives from
 * the `group` names, so it always spans every column. The first group covers
 * the leading columns. The first number column must name a group, or it folds
 * into the unlabelled leading group.
 */
export function columnGroups(
	columns: readonly NumberColumn[],
): readonly ColumnGroup[] {
	const groups: { label: string; span: number }[] = [
		{ label: "", span: LEADING_COLUMNS },
	];
	for (const column of columns) {
		if (column.group) groups.push({ label: column.group, span: 1 });
		else groups[groups.length - 1].span += 1;
	}
	return groups;
}

/** The table's group header row. */
export const COLUMN_GROUPS = columnGroups(NUMBER_COLUMNS);
