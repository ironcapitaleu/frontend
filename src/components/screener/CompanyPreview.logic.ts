// The parts of the company preview that read the row: "Why it matched" and
// the key figures. DESIGN.md §7, "Company preview", parts 2 and 3.

import type { ScreenerRow } from "@/lib/screener/source";

import { COLUMNS, type NumberColumn } from "./ScreenerTable.logic";
import {
	amountFormat,
	CHANGE_TONE_CLASS,
	type ChangeTone,
	formatRatio,
	MISSING,
	MISSING_INK,
} from "./format";
import {
	boundRowField,
	describeActiveFilters,
	type FilterState,
	type NumericRowField,
} from "./screener.logic";

/** One cell of the key figures grid. */
export interface KeyFigure {
	readonly field: NumericRowField;
	readonly label: string;
	/** The value as the reader reads it, or {@link MISSING}. */
	readonly text: string;
	/**
	 * The ink class of the value: dimmed for a missing value, `positive` or
	 * `negative` for a figure whose color follows its sign, or `null` for the
	 * `foreground` ink.
	 */
	readonly ink: string | null;
}

/** One line of "Why it matched": an active filter and the value it read. */
export interface MatchReason {
	/** The filter, or for a search the part of the row that holds the text. */
	readonly label: string;
	/** The value of the company, as the key figures write it. */
	readonly value: string;
	/** The bound, such as `≥ 30%`, or `contains “app”` for a search. */
	readonly bound: string;
}

/** Writes the value of a figure for a row that reports in `currency`. */
type FigureFormat = (value: number, currency: string) => string;

/** How one key figure reads. */
interface FigureSpec {
	readonly field: NumericRowField;
	readonly label: string;
	readonly format: FigureFormat;
	/** The tone of a value. Only revenue growth and free cash flow have one, as DESIGN.md §7 says. */
	readonly toneOf?: (value: number) => ChangeTone;
}

/** Writes an amount with the symbol of its currency, such as `$478.8B`. */
const inCurrency: FigureFormat = (value, currency) =>
	amountFormat(currency)(value);

/** Writes a share count in short form with two decimals, such as `14.53B`. */
const COUNT_FORMAT = new Intl.NumberFormat("en-US", {
	notation: "compact",
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

/**
 * The figure of a table column, with its label and tone. An amount column
 * passes `inCurrency`, because the table writes amounts without a symbol.
 */
function fromColumn(
	column: NumberColumn,
	format: FigureFormat = (value) => column.format(value),
): FigureSpec {
	return {
		field: column.field,
		label: column.label,
		format,
		toneOf: column.toneOf,
	};
}

/** The gold columns of DESIGN.md §7, "Columns", in the order of the table. */
const FIGURES: readonly FigureSpec[] = [
	fromColumn(COLUMNS.revenueTtm, inCurrency),
	fromColumn(COLUMNS.revenueGrowthTtm),
	{ field: "netIncomeTtm", label: "Net income", format: inCurrency },
	fromColumn(COLUMNS.grossMarginTtm),
	fromColumn(COLUMNS.operatingMarginTtm),
	fromColumn(COLUMNS.netMarginTtm),
	fromColumn(COLUMNS.freeCashFlowTtm, inCurrency),
	fromColumn(COLUMNS.freeCashFlowMarginTtm),
	{
		field: "researchDevelopmentShareTtm",
		label: "R&D share",
		format: formatRatio,
	},
	{
		field: "cashAndInvestments",
		label: "Cash and investments",
		format: inCurrency,
	},
	{ field: "longTermDebt", label: "Long-term debt", format: inCurrency },
	fromColumn(COLUMNS.netDebt, inCurrency),
	{ field: "equity", label: "Equity", format: inCurrency },
	{
		field: "sharesOutstanding",
		label: "Common shares outstanding",
		format: (value) => COUNT_FORMAT.format(value),
	},
	fromColumn(COLUMNS.sharesChange1y),
];

/**
 * The 15 key figures of `row`, in the order of the table. An amount carries
 * the symbol of the row's currency, such as `$478.8B`. Each figure takes the
 * ink of its table column: revenue growth and free cash flow take `positive`
 * or `negative` by sign, and a flat value is muted.
 * Every other figure keeps the `foreground` ink.
 */
export function keyFigures(row: ScreenerRow): KeyFigure[] {
	return FIGURES.map((spec) => {
		const value = row[spec.field];
		return {
			field: spec.field,
			label: spec.label,
			text: value === null ? MISSING : spec.format(value, row.currency),
			ink: figureInk(spec, value),
		};
	});
}

/**
 * One line per active filter, in the order of the filter chips. A numeric
 * filter names the value of the company and the bound. A search names the
 * ticker when the ticker holds the text, and the name otherwise. A filter
 * whose value is `null` reads {@link MISSING}. An empty list means that no
 * filter is active.
 */
export function whyItMatched(
	row: ScreenerRow,
	filters: FilterState,
): MatchReason[] {
	return describeActiveFilters(filters).map(({ field, label, value }) => {
		if (field === "search") return searchReason(row, value);
		const rowField = boundRowField(field);
		const spec = FIGURES.find((figure) => figure.field === rowField);
		const rowValue = row[rowField];
		return {
			label,
			value:
				spec === undefined || rowValue === null
					? MISSING
					: spec.format(rowValue, row.currency),
			bound: value,
		};
	});
}

/** The search line: the part of the row that holds `query`, in any case. */
function searchReason(row: ScreenerRow, query: string): MatchReason {
	const inTicker =
		row.ticker?.toLowerCase().includes(query.toLowerCase()) ?? false;
	return {
		label: inTicker ? "Ticker" : "Name",
		value: inTicker && row.ticker !== null ? row.ticker : row.name,
		bound: `contains “${query}”`,
	};
}

/** The ink class of a figure, or `null` for the `foreground` ink. */
function figureInk(spec: FigureSpec, value: number | null): string | null {
	if (value === null) return MISSING_INK;
	return spec.toneOf ? CHANGE_TONE_CLASS[spec.toneOf(value)] : null;
}
