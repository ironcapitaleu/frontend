import type {
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import { formatInUnit } from "../../../components/company/format";
import type { FinancialsBlock } from "../../../lib/company/companyFile";
import { derivedQuarters } from "../../../lib/company/derivedQuarters";
import type {
	ConceptRow,
	LayoutRow,
} from "../../../lib/company/statementLayouts";
import type { PeriodView } from "../../../lib/company/tabs";
import type { Nullable } from "../../../lib/company/types";
import { toChartPeriod, windowStart } from "./chartSeries";
import { roundsToZero } from "./incomeCards";
import { isRevenueBeforeInterest } from "./industryFlow";
import { conceptRow, type CostRow, costRows } from "./layoutIncome";

/** Reads the values of a line over the periods of a window. */
type AmountsOf = (concept: string) => readonly Nullable<number>[];

/** One line of card 2.4: its amounts over the window, and the lines of the file behind them. */
interface CostLine {
	readonly key: string;
	readonly name: string;
	readonly amounts: readonly Nullable<number>[];
	readonly reads: readonly string[];
}

/**
 * Returns card 2.4 along `rows`, the income statement of a layout: each cost
 * as a share of revenue, as lines over the periods of the window of `view`.
 *
 * - The parts of a cost take its place, and one more line holds the rest of
 *   it. {@link drawnParts} selects the parts. When no selected part has a value
 *   in the window, the cost itself takes the line.
 * - A share is `null` where the line is missing or the revenue is not above
 *   zero. A line with no share in the window is left out.
 */
export function layoutCostShares(
	block: FinancialsBlock,
	rows: readonly LayoutRow[],
	view: PeriodView,
	phone = false,
): ChartSeriesProps {
	const from = windowStart(block, view, phone);
	const amountsFrom =
		(start: number): AmountsOf =>
		(concept) =>
			block.periods
				.slice(start)
				.map((_, at) => block.line(concept)[start + at] ?? null);
	const amountsOf = amountsFrom(from);
	// The window of a desktop selects the parts, so each screen splits a cost the same way.
	const desktopAmountsOf = amountsFrom(windowStart(block, view));
	const revenues = amountsOf("Revenue");
	const lines: CostLine[] = [
		...interestLine(block, rows, from),
		...costRows(rows).flatMap((cost) =>
			costLines(cost, drawnParts(cost, desktopAmountsOf), amountsOf),
		),
	];
	const series: ChartSeries[] = lines.map(({ key, name, amounts, reads }) => {
		const derived =
			view === "quarterly" ? derivedQuarters(block, ["Revenue", ...reads]) : [];
		return {
			key,
			name,
			points: amounts.map((amount, at) => ({
				value: shareOf(amount, revenues[at]),
				derived: derived[from + at] === true,
			})),
			format: (value: number) => formatInUnit(value, "percent"),
		};
	});
	return {
		periods: block.periods.slice(from).map(toChartPeriod),
		series: series.filter(({ points }) =>
			points.some(({ value }) => value !== null),
		),
	};
}

/**
 * Returns the parts of a cost that take a line. A part takes one when more
 * than half of the periods with the cost or a part hold it. Without a total,
 * no rest can hold a part, so each part with a value takes a line.
 */
function drawnParts(
	{ row, parts }: CostRow,
	amountsOf: AmountsOf,
): ConceptRow[] {
	const whole = amountsOf(row.concept);
	const all = [whole, ...parts.map(({ concept }) => amountsOf(concept))];
	const held = whole.flatMap((_, at) =>
		all.some((amounts) => amounts[at] !== null) ? [at] : [],
	);
	const countOf = (amounts: readonly Nullable<number>[]) =>
		held.filter((at) => amounts[at] !== null).length;
	const hasTotal = countOf(whole) > 0;
	return parts.filter(({ concept }) => {
		const count = countOf(amountsOf(concept));
		return hasTotal ? count > held.length / 2 : count > 0;
	});
}

/**
 * Returns the lines of one cost: each part of `drawn` with a value, and the
 * rest. If no part has a value, returns the cost itself.
 */
function costLines(
	{ row, rest }: CostRow,
	drawn: readonly ConceptRow[],
	amountsOf: AmountsOf,
): CostLine[] {
	const line = ({ concept, label }: ConceptRow): CostLine => ({
		key: concept,
		name: label,
		amounts: amountsOf(concept),
		reads: [concept],
	});
	const whole = line(row);
	// A part of the desktop window can lack a value in each period of a phone.
	const filed = drawn
		.map(line)
		.filter(({ amounts }) => amounts.some((amount) => amount !== null));
	if (filed.length === 0) return [whole];
	// Without one of the parts, the rest holds that part too, so it takes no value.
	const left = whole.amounts.map((amount, at) => {
		const values = filed.map(({ amounts }) => amounts[at]);
		return amount === null || values.includes(null)
			? null
			: amount - values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
	});
	const hasRest = left.some(
		(value, at) =>
			value !== null && !roundsToZero(value, whole.amounts[at] ?? 0),
	);
	if (rest === null || !hasRest) return filed;
	return [
		...filed,
		{
			key: `other${rest.concept}`,
			name: rest.label,
			amounts: left,
			reads: [row.concept, ...filed.map(({ key }) => key)],
		},
	];
}

function shareOf(
	amount: Nullable<number>,
	revenue: Nullable<number>,
): Nullable<number> {
	return amount === null || revenue === null || revenue <= 0
		? null
		: amount / revenue;
}

/** Returns the interest expense in the periods whose revenue holds the interest income, or no line when the layout has no such row. */
function interestLine(
	block: FinancialsBlock,
	rows: readonly LayoutRow[],
	from: number,
): CostLine[] {
	const row = conceptRow(rows, "OperatingInterestExpense");
	if (row === undefined) return [];
	const amounts = block.periods.slice(from).map((_, at) => {
		const read = (line: string) => block.line(line)[from + at] ?? null;
		return isRevenueBeforeInterest(read) ? read(row.concept) : null;
	});
	return [{ key: row.concept, name: row.label, amounts, reads: [row.concept] }];
}
