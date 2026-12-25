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
 *   it. A part takes a line when most periods of the cost hold it, so a part
 *   of a few periods stays in the rest. When no part takes a line, the cost
 *   itself does.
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
	const amountsOf = (concept: string) =>
		block.periods
			.slice(from)
			.map((_, at) => block.line(concept)[from + at] ?? null);
	const revenues = amountsOf("Revenue");
	const lines: CostLine[] = [
		...interestLine(block, rows, from),
		...costRows(rows).flatMap((cost) => costLines(cost, amountsOf)),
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

/** Returns the lines of one cost: its parts and the rest of it, or the cost itself. */
function costLines(
	{ row, parts, rest }: CostRow,
	amountsOf: (concept: string) => readonly Nullable<number>[],
): CostLine[] {
	const line = ({ concept, label }: ConceptRow): CostLine => ({
		key: concept,
		name: label,
		amounts: amountsOf(concept),
		reads: [concept],
	});
	const whole = line(row);
	const candidates = parts.map(line);
	const held = whole.amounts.flatMap((_, at) =>
		[whole, ...candidates].some(({ amounts }) => amounts[at] !== null)
			? [at]
			: [],
	);
	const filed = candidates.filter(
		({ amounts }) =>
			held.filter((at) => amounts[at] !== null).length > held.length / 2,
	);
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
