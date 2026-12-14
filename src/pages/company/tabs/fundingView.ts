import type {
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import type { CompanyFile } from "../../../lib/company/companyFile";
import {
	SIDE_PART_HUES,
	type PartHue,
	partHueColor,
	SIDE_HUES,
} from "./balanceSideHues";
import { amountFormat, periodSpan, toChartPeriod } from "./chartSeries";

/** The level of cards 5.2 and 5.3: the whole, or the parts of one side. */
export type FundingLevel = "total" | "liabilities" | "equity";

/** The levels in the order of the switch, with their names. */
export const FUNDING_LEVELS: readonly {
	readonly level: FundingLevel;
	readonly name: string;
}[] = [
	{ level: "total", name: "Total" },
	{ level: "liabilities", name: "Liabilities" },
	{ level: "equity", name: "Equity" },
];

/** One part of a level, as a series, and the level that a click on it opens. */
export interface FundingPart extends ChartSeries {
	/** The level that the part breaks into, or `null` for a part with no parts. */
	readonly opens: FundingLevel | null;
}

/** The parts of one level at each fiscal year end, ready to draw. */
export interface FundingView extends ChartSeriesProps {
	readonly series: readonly FundingPart[];
	/**
	 * `true` when no tagged part of the level can be negative, so its parts
	 * stack (DESIGN.md §3 "Form"). Equity, retained earnings and other
	 * comprehensive income can be negative, so the total and the equity draw
	 * side by side. A rest of the liabilities below zero, from a tagging
	 * mismatch, still draws below the zero line.
	 */
	readonly stacks: boolean;
	/** The whole of the level at each fiscal year end, or `null` where the file lacks it. */
	readonly totals: readonly (number | null)[];
	/** Names the periods and the currency, such as `FY2021 to FY2026 · USD`. */
	readonly caption: string;
}

/** A part of a level: its name, how to read it from the file, and what it opens. */
interface PartSource {
	readonly key: string;
	readonly name: string;
	readonly opens?: FundingLevel;
	readonly values: (line: Lines) => readonly (number | null)[];
}

/** Reads a line of the latest file, one value per fiscal year end. */
type Lines = (concept: string) => readonly (number | null)[];

/**
 * The parts of each level. A part named "Other" is the rest of its whole
 * after the parts that the file holds, so the parts of a level add up to it.
 */
const LEVELS: Readonly<
	Record<
		FundingLevel,
		{
			readonly whole: (line: Lines) => readonly (number | null)[];
			readonly parts: readonly PartSource[];
		}
	>
> = {
	total: {
		whole: (line) => sum(line("Liabilities"), line("Equity")),
		parts: [
			{
				key: "liabilities",
				name: "Liabilities",
				opens: "liabilities",
				values: (line) => line("Liabilities"),
			},
			{
				key: "equity",
				name: "Equity",
				opens: "equity",
				values: (line) => line("Equity"),
			},
		],
	},
	liabilities: {
		whole: (line) => line("Liabilities"),
		parts: [
			{
				key: "accountsPayable",
				name: "Accounts payable",
				values: (line) => line("AccountsPayable"),
			},
			{
				key: "debtDueWithinAYear",
				name: "Debt due within a year",
				values: currentDebt,
			},
			{
				key: "otherCurrent",
				name: "Other current liabilities",
				values: (line) =>
					rest(line("CurrentLiabilities"), [
						line("AccountsPayable"),
						currentDebt(line),
					]),
			},
			{
				key: "longTermDebt",
				name: "Long-term debt",
				values: (line) => line("LongTermDebt"),
			},
			{
				key: "otherNonCurrent",
				name: "Other non-current liabilities",
				values: (line) =>
					rest(line("NonCurrentLiabilities"), [line("LongTermDebt")]),
			},
		],
	},
	equity: {
		whole: (line) => line("Equity"),
		parts: [
			{
				key: "paidInAndOther",
				name: "Paid-in capital and other",
				values: (line) =>
					rest(line("Equity"), [
						line("RetainedEarnings"),
						line("AccumulatedOtherComprehensiveIncome"),
					]),
			},
			{
				key: "retainedEarnings",
				name: "Retained earnings",
				values: (line) => line("RetainedEarnings"),
			},
			{
				key: "otherComprehensiveIncome",
				name: "Other comprehensive income",
				values: (line) => line("AccumulatedOtherComprehensiveIncome"),
			},
		],
	},
};

/**
 * Returns the parts of `level` at each fiscal year end of the file, oldest
 * first. A part that the file lacks in a year is `null` there and draws
 * nothing.
 */
export function fundingView(
	file: CompanyFile,
	level: FundingLevel,
): FundingView {
	const { annual } = file.financials;
	const line: Lines = (concept) => annual.line(concept);
	const format = amountFormat(file.company.currency);
	const span = periodSpan(annual.periods);
	const { whole, parts } = LEVELS[level];
	return {
		periods: annual.periods.map(toChartPeriod),
		series: parts.map((part) => ({
			key: part.key,
			name: part.name,
			opens: part.opens ?? null,
			points: part.values(line).map((value) => ({ value })),
			format,
		})),
		stacks: level === "liabilities",
		totals: whole(line),
		caption: [
			span === "" ? "Fiscal year ends" : span,
			file.company.currency,
		].join(" · "),
	};
}

/** A side of the balance sheet, which card 5.3 can open on its own. */
export type FundingSide = "liabilities" | "equity";

/** The sides in the order of the ring. */
export const FUNDING_SIDES: readonly FundingSide[] = ["liabilities", "equity"];

/** One part of the ring of card 5.3, with its side and its place in the side. */
export interface RingPart extends FundingPart {
	/** The side that the part belongs to. */
	readonly side: FundingSide;
	/** The place of the part in its side, from 0. */
	readonly shade: number;
	/** The count of the parts of its side in the ring. */
	readonly shades: number;
}

/** The parts of the ring of card 5.3 at each fiscal year end. */
export interface RingView extends FundingView {
	readonly series: readonly RingPart[];
}

/**
 * Returns the parts of the whole balance sheet with each side in `opened`
 * broken into its parts, so the parts of the liabilities can stand next to
 * the equity. The whole stays the liabilities and the equity.
 */
export function fundingRing(
	file: CompanyFile,
	opened: readonly FundingSide[],
): RingView {
	const total = fundingView(file, "total");
	return {
		...total,
		series: FUNDING_SIDES.flatMap((side) => {
			const parts = opened.includes(side)
				? fundingView(file, side).series
				: total.series.filter(({ key }) => key === side);
			return parts.map((part, shade) => ({
				...part,
				side,
				shade,
				shades: parts.length,
			}));
		}),
	};
}

/** Returns `opened` with `side` open too, in the order of the ring. */
export function openSide(
	opened: readonly FundingSide[],
	side: FundingSide,
): FundingSide[] {
	return FUNDING_SIDES.filter((s) => s === side || opened.includes(s));
}

/**
 * Returns the open sides after a press in the switch of card 5.3, which
 * holds `pressed` after the press. A press on "Total" while a side is open
 * closes both.
 */
export function sidesAfterPress(
	opened: readonly FundingSide[],
	pressed: readonly string[],
): FundingSide[] {
	if (pressed.includes("total") && opened.length > 0) return [];
	return FUNDING_SIDES.filter((side) => pressed.includes(side));
}

/**
 * The share of the side's color, in percent, in the last part of an open
 * side. The rest is the card, so the part stays opaque and a hover fade does
 * not thin it twice. The parts between step evenly.
 */
const LIGHTEST_SHADE = 45;

/**
 * The fill of a part of the ring of card 5.3: the color of its side in
 * `SIDE_HUES`. The parts of an open side step from the full color to a tint,
 * so each side still reads as one arc.
 */
export function shadeColor({
	side,
	shade,
	shades,
}: Pick<RingPart, "side" | "shade" | "shades">): string {
	const color = `var(${SIDE_HUES[side]})`;
	if (shades <= 1) return color;
	const tint = 100 - ((100 - LIGHTEST_SHADE) * shade) / (shades - 1);
	return `color-mix(in oklab, ${color} ${tint}%, var(--card))`;
}

/** Names the ring for a screen reader, such as `Parts of liabilities, and equity`. */
export function ringName(opened: readonly FundingSide[]): string {
	const liabilities = opened.includes("liabilities");
	const equity = opened.includes("equity");
	if (liabilities && equity) return "Parts of liabilities and of equity";
	if (liabilities) return "Parts of liabilities, and equity";
	if (equity) return "Liabilities, and parts of equity";
	return "Liabilities and equity";
}

/**
 * The debt due within a year: the long-term debt with its current
 * maturities, less the long-term debt. It is `null` where either is missing.
 */
function currentDebt(line: Lines): readonly (number | null)[] {
	return sum(
		line("LongTermDebtIncludingCurrentMaturities"),
		line("LongTermDebt").map((value) => (value === null ? null : -value)),
	);
}

/**
 * Returns `whole` less the `parts` in each year. A part that is missing in a
 * year counts as zero. The rest is `null` where the whole is missing.
 */
function rest(
	whole: readonly (number | null)[],
	parts: readonly (readonly (number | null)[])[],
): (number | null)[] {
	return whole.map((value, index) =>
		value === null
			? null
			: parts.reduce((left, part) => left - (part[index] ?? 0), value),
	);
}

/** Returns `a` plus `b` in each year, or `null` where either is missing. */
function sum(
	a: readonly (number | null)[],
	b: readonly (number | null)[],
): (number | null)[] {
	return a.map((value, index) => {
		const other = b[index] ?? null;
		return value === null || other === null ? null : value + other;
	});
}

/**
 * Returns the color of each series of card 5.2 at `level`, in the order of
 * the series. The total takes the color of each side, in the order of
 * `FUNDING_SIDES`. The parts of a side take `SIDE_PART_HUES`, and a part past
 * the end of the list takes its last color.
 */
export function levelColors(level: FundingLevel, count: number): string[] {
	if (level === "total") {
		return FUNDING_SIDES.map((side) =>
			shadeColor({ side, shade: 0, shades: 1 }),
		);
	}
	const hues = SIDE_PART_HUES[level];
	return Array.from({ length: count }, (_, index) =>
		partHueColor(hues[Math.min(index, hues.length - 1)] as PartHue),
	);
}
