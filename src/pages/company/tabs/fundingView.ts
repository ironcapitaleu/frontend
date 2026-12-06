import type {
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { amountFormat, periodSpan, toChartPeriod } from "./chartSeries";

/** The level of cards 5.3 and 5.4: the whole, or the parts of one side. */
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
