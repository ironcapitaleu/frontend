import type {
	ChartSeries,
	ChartSeriesProps,
} from "../../../components/company/ChartCard";
import { formatInUnit } from "../../../components/company/format";
import type {
	FinancialsBlock,
	IndustryTemplate,
} from "../../../lib/company/companyFile";
import { derivedQuarters } from "../../../lib/company/derivedQuarters";
import type {
	ConceptRow,
	LayoutRow,
	OtherRow,
} from "../../../lib/company/statementLayouts";
import type { PeriodView } from "../../../lib/company/tabs";
import type { Nullable } from "../../../lib/company/types";
import { type Bridge, Running } from "./cashBridge";
import { toChartPeriod, windowStart } from "./chartSeries";
import { roundsToZero } from "./incomeCards";
import { isRevenueBeforeInterest } from "./industryFlow";

/** Reads the value of a line in one period, or `null` when the period lacks it. */
type LineReader = (line: string) => Nullable<number>;

/** A cost between the revenue and the income before tax, and the rows that it adds up. */
interface CostRow {
	readonly row: ConceptRow;
	readonly parts: readonly ConceptRow[];
	/** The row that holds what the parts leave of the cost, or `null` when the layout has none. */
	readonly rest: Nullable<OtherRow>;
}

/** The cost of a bank whose revenue holds the interest income. Its layout puts the row above the revenue. */
const INTEREST_EXPENSE: CostRow = {
	row: {
		kind: "concept",
		concept: "OperatingInterestExpense",
		label: "Interest expense",
		depth: 1,
		weight: -1,
	},
	parts: [],
	rest: null,
};

/**
 * Whether cards 2.3 and 2.4 follow the statement layout of `template`. The
 * layouts of a bank and of an insurer hold no operating income, so
 * {@link layoutBridge} and {@link layoutCostShares} draw the cards.
 */
export function readsLayout(template: Nullable<IndustryTemplate>): boolean {
	return template === "bank" || template === "insurer";
}

/**
 * Returns the income bridge of the period at `index` along `rows`, the income
 * statement of a layout, or `null` when the file lacks revenue or net income
 * there. It runs from the revenue, minus each cost of the layout, to the income
 * before tax, minus the income tax, to the net income.
 *
 * - A cost without a value gives way to its parts, such as the benefits and
 *   claims of an insurer that files no total of its costs.
 * - One row holds what the costs leave open before tax, and "Other items" what
 *   is open after tax. Each takes a row only when it is not zero.
 * - When the file lacks the income before tax, it is the net income plus the
 *   income tax, and the note says so.
 *
 * The key of each row is the key of its row in card 2.1, so the pointer lights
 * it. A row that the table does not show lights nothing.
 */
export function layoutBridge(
	block: FinancialsBlock,
	rows: readonly LayoutRow[],
	view: PeriodView,
	index: number,
): Bridge | null {
	const period = block.periods[index];
	const read = (line: string) => block.line(line)[index] ?? null;
	const revenue = read("Revenue");
	const netIncome = read("NetIncome");
	if (period === undefined || revenue === null || netIncome === null) {
		return null;
	}
	const incomeTax = read("IncomeTaxExpense");
	const filedPretax = read("PretaxIncome");
	const pretax =
		filedPretax ?? (incomeTax === null ? null : netIncome + incomeTax);
	const beforeInterest = isRevenueBeforeInterest(read);
	const costs = filedCosts(
		beforeInterest ? [INTEREST_EXPENSE, ...costRows(rows)] : costRows(rows),
		read,
	);
	const steps = new Running();
	const step = (key: string, label: string, value: number) =>
		steps.step(key, label, "income", value);
	const total = (key: string, label: string, value: number) =>
		steps.total(key, label, "income", value);
	const rest = (key: string, label: string, value: number) =>
		roundsToZero(value, revenue) ? [] : [step(key, label, value)];
	const costSum = costs.reduce((sum, { value }) => sum + value, 0);
	const beforeTax = pretax ?? revenue + costSum;
	const openBeforeTax = beforeTax - revenue - costSum;
	const bars = [
		total(
			"Revenue",
			beforeInterest ? "Total revenue" : labelOf(rows, "Revenue"),
			revenue,
		),
		...costs.map(({ concept, label, value }) => step(concept, label, value)),
		...rest(
			"otherPretaxIncome",
			restLabel(openBeforeTax, costs.length > 0),
			openBeforeTax,
		),
		...(pretax === null
			? []
			: [total("PretaxIncome", labelOf(rows, "PretaxIncome"), pretax)]),
		...(incomeTax === null
			? []
			: [
					step(
						"IncomeTaxExpense",
						labelOf(rows, "IncomeTaxExpense"),
						-incomeTax,
					),
				]),
		...rest(
			"otherNetIncome",
			pretax !== null && incomeTax === null
				? "Income tax and other items"
				: "Other items",
			netIncome - beforeTax + (incomeTax ?? 0),
		),
		total("NetIncome", labelOf(rows, "NetIncome"), netIncome),
	];
	const reads = [
		"Revenue",
		...costs.map(({ concept }) => concept),
		"PretaxIncome",
		"IncomeTaxExpense",
		"NetIncome",
	];
	return {
		period,
		derived:
			view === "quarterly" && derivedQuarters(block, reads)[index] === true,
		...(filedPretax === null &&
			pretax !== null && {
				note: `The company file holds no income before tax for ${period.label}, so the bridge adds the income tax to the net income.`,
			}),
		sections: [{ key: "income", label: null, total: netIncome, rows: bars }],
		closing: [],
		...steps.extent(),
	};
}

/** One line of card 2.4: its amounts over the window, and the lines of the file that they read. */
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
 *   it. If the file lacks every part in a period that has the cost, the cost
 *   itself takes the line in every period.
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
	const paidInterest = amountsOf(INTEREST_EXPENSE.row.concept).map(
		(value, at) =>
			isRevenueBeforeInterest((line) => block.line(line)[from + at] ?? null)
				? value
				: null,
	);
	const lines: CostLine[] = [
		{
			key: INTEREST_EXPENSE.row.concept,
			name: INTEREST_EXPENSE.row.label,
			amounts: paidInterest,
			reads: [INTEREST_EXPENSE.row.concept],
		},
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
	const filed = parts
		.map(line)
		.filter(({ amounts }) => amounts.some((amount) => amount !== null));
	const splits =
		filed.length > 0 &&
		whole.amounts.every(
			(amount, at) =>
				amount === null || filed.some(({ amounts }) => amounts[at] !== null),
		);
	if (!splits) return [whole];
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

/** Returns the costs of `rows`, each with its parts: the lines one level below the totals, between the revenue and the income before tax. */
function costRows(rows: readonly LayoutRow[]): CostRow[] {
	const place = (concept: string) =>
		rows.findIndex((row) => row.kind === "concept" && row.concept === concept);
	const between = rows.slice(place("Revenue") + 1, place("PretaxIncome"));
	return between.flatMap((row, at) => {
		if (row.kind !== "concept" || row.depth !== 1) return [];
		const end = between.findIndex(
			({ depth }, index) => index > at && depth <= 1,
		);
		const deeper = between.slice(at + 1, end === -1 ? between.length : end);
		return [
			{
				row,
				parts: deeper.filter((one) => one.kind === "concept"),
				rest: deeper.find((one) => one.kind === "other") ?? null,
			},
		];
	});
}

/** Returns each cost with a value, below zero when it reduces the income. A cost without a value gives way to its parts. */
function filedCosts(costs: readonly CostRow[], read: LineReader) {
	const signed = ({ concept, label, weight }: ConceptRow, sign: number) => {
		const value = read(concept);
		return value === null
			? []
			: [{ concept, label, value: sign * weight * value }];
	};
	return costs.flatMap(({ row, parts }) =>
		read(row.concept) === null
			? parts.flatMap((part) => signed(part, row.weight))
			: signed(row, 1),
	);
}

/** Names what the costs leave open before tax, with the words of card 3.5. */
function restLabel(value: number, hasCosts: boolean): string {
	if (value > 0) return "Other income";
	return hasCosts ? "Other expenses" : "Costs and expenses";
}

/** Returns the label that the layout gives to the line `concept`. */
function labelOf(rows: readonly LayoutRow[], concept: string): string {
	const row = rows.find(
		(one) => one.kind === "concept" && one.concept === concept,
	);
	return row?.label ?? concept;
}
