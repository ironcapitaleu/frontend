// The ready-made ranges, the counts, and the text fields of a filter menu.
// DESIGN.md §7, "Filters", holds the rules.

import type { ScreenerRow } from "@/lib/screener/source";

import {
	clearFilter,
	type FieldUnit,
	type FilterState,
	fieldUnit,
	filterRows,
	formatBound,
	type NumericRowField,
	type Range,
	setRange,
} from "./screener.logic";

/** One ready-made range of a menu. */
export interface RangeOption {
	/** The name, made from the bounds, such as `At least 20%` or `1B to 10B`. */
	readonly label: string;
	readonly range: Range;
	/** How many companies meet this range and every filter on another field. */
	readonly count: number;
	/** Whether the filter of the field is this range. */
	readonly active: boolean;
}

/** The text of "From" and "To" while the reader edits. `null` means not edited. */
export interface RangeDraft {
	readonly min: string | null;
	readonly max: string | null;
}

/** What a text field holds: a bound, `null` for an empty field, or text that names no number. */
type BoundReading =
	| { readonly valid: true; readonly bound: number | null }
	| { readonly valid: false };

/** What the two text fields hold: a range, or the ends whose text names no number. */
export type DraftReading =
	| { readonly valid: true; readonly range: Range }
	| { readonly valid: false; readonly min: boolean; readonly max: boolean };

/** A draft that edits no end. */
export const UNEDITED: RangeDraft = { min: null, max: null };

/** What each field measures, in one or two short sentences. */
const DEFINITIONS: Readonly<Record<NumericRowField, string>> = {
	revenueTtm: "Revenue over the trailing twelve months.",
	revenueGrowthTtm: "Revenue against the twelve months before.",
	grossMarginTtm: "Gross profit as a share of revenue.",
	operatingMarginTtm: "Operating income as a share of revenue.",
	netMarginTtm: "Net income as a share of revenue.",
	freeCashFlowTtm: "Operating cash flow less capital expenditures.",
	freeCashFlowMarginTtm: "Free cash flow as a share of revenue.",
	netDebt:
		"Long-term debt less cash and investments, without the debt due within a year. Below 0, cash and investments exceed the long-term debt.",
	sharesChange1y:
		"Common shares outstanding against one year before. Below 0%, the count fell.",
	netIncomeTtm: "Net income over the trailing twelve months.",
	researchDevelopmentShareTtm:
		"Research and development as a share of revenue.",
	cashAndInvestments: "Cash and investments at the latest quarter end.",
	longTermDebt:
		"Long-term debt at the latest quarter end, without the part due within a year.",
	equity: "Equity at the latest quarter end.",
	sharesOutstanding: "Common shares outstanding at the latest count.",
};

/** The ready-made ranges of each field, as `[min, max]`. A field without an entry has none. */
const READY_MADE_RANGES: Readonly<
	Partial<
		Record<
			NumericRowField,
			readonly (readonly [number | null, number | null])[]
		>
	>
> = {
	revenueTtm: [
		[100e9, null],
		[10e9, 100e9],
		[1e9, 10e9],
		[100e6, 1e9],
		[null, 100e6],
	],
	revenueGrowthTtm: [
		[0.2, null],
		[0.1, null],
		[0, null],
		[null, 0],
	],
	grossMarginTtm: [
		[0.6, null],
		[0.4, null],
		[0.2, null],
	],
	operatingMarginTtm: [
		[0.3, null],
		[0.2, null],
		[0.1, null],
		[0, null],
		[null, 0],
	],
	freeCashFlowMarginTtm: [
		[0.3, null],
		[0.15, null],
		[0.05, null],
		[0, null],
	],
	netDebt: [
		[null, 0],
		[null, 1e9],
		[null, 10e9],
		[10e9, null],
	],
	sharesChange1y: [
		[null, -0.02],
		[null, 0],
		[null, 0.02],
		[0.02, null],
	],
};

/** A number with an optional sign, thousands separators, and one unit letter or `%`. */
const BOUND_TEXT =
	/^([-−]?)((?:[1-9]\d{0,2}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)\s*([kmbt%]?)$/i;

/** The power of ten of each unit letter of an amount. */
const EXPONENTS: Readonly<Record<string, number>> = {
	"": 0,
	k: 3,
	m: 6,
	b: 9,
	t: 12,
};

/** The power of ten that turns a percentage into a fraction. */
const PERCENT_EXPONENT = -2;

/** Formats an amount for a text field. It keeps the digits that a chip rounds away. */
const AMOUNT_TEXT_FORMAT = new Intl.NumberFormat("en-US", {
	notation: "compact",
	maximumFractionDigits: 6,
});

/** Formats a percentage for a text field, with the digits that a chip rounds away. */
const PERCENT_TEXT_FORMAT = new Intl.NumberFormat("en-US", {
	maximumFractionDigits: 6,
	useGrouping: false,
});

/** What `field` measures, in one or two short sentences. */
export function fieldDefinition(field: NumericRowField): string {
	return DEFINITIONS[field];
}

/**
 * The ready-made ranges of `field`, each with the number of companies it
 * gives. A field without ready-made ranges gives an empty list.
 *
 * @param rows the companies that the screener shows, before any filter
 * @param filters the filters in force
 * @param field the field of the menu
 */
export function rangeOptions(
	rows: readonly ScreenerRow[],
	filters: FilterState,
	field: NumericRowField,
): RangeOption[] {
	const others = clearFilter(filters, field);
	const candidates = filterRows(rows, others);
	const current = filters.ranges[field];
	return (READY_MADE_RANGES[field] ?? []).map(([min, max]) => ({
		label: rangeLabel({ min, max }, fieldUnit(field)),
		range: { min, max },
		count: filterRows(candidates, setRange(others, field, { min, max })).length,
		active: current?.min === min && current.max === max,
	}));
}

/**
 * How many of `rows` hold no value for `field`.
 *
 * @param rows the companies that the screener shows, before any filter
 * @param field the field to check
 */
export function countMissing(
	rows: readonly ScreenerRow[],
	field: NumericRowField,
): number {
	return rows.filter((row) => row[field] === null).length;
}

/**
 * The text that a field shows for `bound`, such as `1.234B`, `−2%`, or an
 * empty text for an open end. {@link readDraft} reads it back.
 */
export function boundText(bound: number | null, unit: FieldUnit): string {
	if (bound === null) return "";
	const size =
		unit === "ratio"
			? `${PERCENT_TEXT_FORMAT.format(Math.abs(bound) * 100)}%`
			: AMOUNT_TEXT_FORMAT.format(Math.abs(bound));
	const roundsToZero = size === "0" || size === "0%";
	return bound < 0 && !roundsToZero ? `−${size}` : size;
}

/**
 * Reads the two text fields. An end that the reader did not edit keeps its
 * bound from `range`, and an empty text opens the end. An amount takes text
 * such as `1.5B`, `300M`, or `1,000,000`. A ratio takes a percentage, with or
 * without `%`, so `20` and `20%` both give `0.2`. Both take a minus sign.
 *
 * @param draft the text of each edited end
 * @param range the range in force
 * @param unit the unit of the field
 */
export function readDraft(
	draft: RangeDraft,
	range: Range,
	unit: FieldUnit,
): DraftReading {
	const min = readEnd(draft.min, range.min, unit);
	const max = readEnd(draft.max, range.max, unit);
	return min.valid && max.valid
		? { valid: true, range: { min: min.bound, max: max.bound } }
		: { valid: false, min: !min.valid, max: !max.valid };
}

/** The bound of one end: the text if the reader edited it, else the `current` bound. */
function readEnd(
	text: string | null,
	current: number | null,
	unit: FieldUnit,
): BoundReading {
	return text === null
		? { valid: true, bound: current }
		: readBound(text.trim(), unit);
}

function readBound(text: string, unit: FieldUnit): BoundReading {
	if (text === "") return { valid: true, bound: null };
	const match = BOUND_TEXT.exec(text);
	if (match === null) return { valid: false };
	const [, sign, digits, suffix] = match;
	const letter = suffix.toLowerCase();
	const fits =
		unit === "ratio" ? letter === "" || letter === "%" : letter !== "%";
	if (!fits) return { valid: false };
	const exponent = unit === "ratio" ? PERCENT_EXPONENT : EXPONENTS[letter];
	// The parser rounds once. `4.1 * 1e9` rounds twice and gives 4099999999.9999995.
	const scaled = Number(`${digits.replaceAll(",", "")}e${exponent}`);
	// `-0` compares equal to 0, but a strict check of the state tells them apart.
	return { valid: true, bound: sign === "" || scaled === 0 ? scaled : -scaled };
}

/** A ready-made range in words, such as `At least 20%`, `At most 0`, or `1B to 10B`. */
function rangeLabel({ min, max }: Range, unit: FieldUnit): string {
	if (min === null) return `At most ${formatBound(max ?? 0, unit)}`;
	if (max === null) return `At least ${formatBound(min, unit)}`;
	return `${formatBound(min, unit)} to ${formatBound(max, unit)}`;
}
