// The parts of the company preview that read the row: "Why it matched" and
// the key figures. DESIGN.md §7, "Company preview", parts 2 and 3.

import type { ScreenerRow } from "@/lib/screener/source";
import { amountFormat } from "@/pages/company/tabs/chartSeries";

import {
	changeTone,
	CHANGE_TONE_CLASS,
	formatRatio,
	formatSignedRatio,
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

/** How one key figure reads. */
interface FigureSpec {
	readonly field: NumericRowField;
	readonly label: string;
	readonly unit: "amount" | "ratio" | "change" | "count";
	/** Whether the color follows the sign. DESIGN.md §7 allows it for two figures only. */
	readonly toned?: true;
}

/**
 * The gold columns of DESIGN.md §7, "Columns", in the order of the table. A
 * row of three in the grid holds one or two groups.
 */
const FIGURES: readonly FigureSpec[] = [
	{ field: "revenueTtm", label: "Revenue", unit: "amount" },
	{
		field: "revenueGrowthTtm",
		label: "Revenue growth",
		unit: "change",
		toned: true,
	},
	{ field: "netIncomeTtm", label: "Net income", unit: "amount" },
	{ field: "grossMarginTtm", label: "Gross margin", unit: "ratio" },
	{ field: "operatingMarginTtm", label: "Operating margin", unit: "ratio" },
	{ field: "netMarginTtm", label: "Net margin", unit: "ratio" },
	{
		field: "freeCashFlowTtm",
		label: "Free cash flow",
		unit: "amount",
		toned: true,
	},
	{ field: "freeCashFlowMarginTtm", label: "FCF margin", unit: "ratio" },
	{ field: "researchDevelopmentShareTtm", label: "R&D share", unit: "ratio" },
	{
		field: "cashAndInvestments",
		label: "Cash and investments",
		unit: "amount",
	},
	{ field: "longTermDebt", label: "Long-term debt", unit: "amount" },
	{ field: "netDebt", label: "Net debt", unit: "amount" },
	{ field: "equity", label: "Equity", unit: "amount" },
	{ field: "sharesOutstanding", label: "Shares outstanding", unit: "count" },
	{ field: "sharesChange1y", label: "Shares, 1Y change", unit: "change" },
];

/** Writes a share count in short form with two decimals, such as `14.53B`. */
const COUNT_FORMAT = new Intl.NumberFormat("en-US", {
	notation: "compact",
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

/**
 * The 15 key figures of `row`, in the order of the table. An amount carries
 * the symbol of the row's currency, such as `$478.8B`. Revenue growth and
 * free cash flow take `positive` or `negative` by sign. A flat value and
 * every other figure keep the `foreground` ink.
 */
export function keyFigures(row: ScreenerRow): KeyFigure[] {
	const formatAmount = amountFormat(row.currency);
	return FIGURES.map((spec) => {
		const value = row[spec.field];
		return {
			field: spec.field,
			label: spec.label,
			text: value === null ? MISSING : formatFigure(spec, value, formatAmount),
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
	const formatAmount = amountFormat(row.currency);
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
					: formatFigure(spec, rowValue, formatAmount),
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

/** Writes `value` in the unit of `spec`. */
function formatFigure(
	spec: FigureSpec,
	value: number,
	formatAmount: (value: number) => string,
): string {
	switch (spec.unit) {
		case "amount":
			return formatAmount(value);
		case "ratio":
			return formatRatio(value);
		case "change":
			return formatSignedRatio(value);
		case "count":
			return COUNT_FORMAT.format(value);
	}
}

/** The ink class of a figure, or `null` for the `foreground` ink. */
function figureInk(spec: FigureSpec, value: number | null): string | null {
	if (value === null) return MISSING_INK;
	if (spec.toned === undefined) return null;
	const tone = changeTone(spec.unit === "change" ? value * 100 : value);
	return tone === "neutral" ? null : CHANGE_TONE_CLASS[tone];
}
