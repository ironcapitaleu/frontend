import { segmentAxes } from "../../../lib/company/segmentAxes";
import { amountFormat } from "@/components/screener/format";
import type { ChartPeriod } from "../../../components/company/ChartCard";
import {
	buildFlow,
	type Flow,
	type FlowLink,
} from "../../../components/company/flow";
import { seriesColor } from "../../../components/company/periodChart";
import type {
	CompanyFile,
	FiscalPeriod,
	SegmentAxis,
	SegmentsHistory,
} from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import { toChartPeriod } from "./chartSeries";
import {
	BALANCE_NAME,
	drawnSum,
	type FlowPart,
	type FlowTotal,
	isGap,
	link,
	MAX_ROUNDING_SHARE,
	netLinks,
	netNodes,
	node,
	partLinks,
	UNASSIGNED_NAME,
} from "./flowLinks";
import {
	hasRevenueSources,
	industryFlow,
	industryTotalOf,
	segmentsLeft,
} from "./industryFlow";
import {
	AXIS_LABELS,
	ENTRY_NOUN,
	partsOf,
	type SegmentPart,
	segmentParts,
	segmentWindow,
} from "./segmentCards";

/** Card 3.5 of one axis, one measure, and one fiscal year. */
export interface SegmentFlowCard {
	readonly title: string;
	/** Names the fiscal year and the unit, such as `FY2026 · USD`. */
	readonly caption: string;
	/** Names the chart for a screen reader. */
	readonly label: string;
	/** The fiscal years in which a part holds the measure, newest first. */
	readonly years: readonly FiscalPeriod[];
	readonly year: ChartPeriod;
	/** The amount that every share divides by, such as the revenue. */
	readonly whole: number;
	/** What a share is of, such as `revenue`. */
	readonly wholeName: string;
	/** The flow, or the reason why the year has none. */
	readonly content:
		| { readonly kind: "flow"; readonly flow: Flow; readonly note?: string }
		| { readonly kind: "empty"; readonly reason: string };
}

/**
 * Returns the flow from the parts through the revenue to the net income.
 * Flow in equals flow out at each node between, and no link is negative:
 *
 * - When the parts add up to less than the revenue, {@link UNASSIGNED_NAME} is
 *   one more source. When they add up to more, {@link BALANCE_NAME} takes flow
 *   from each part in proportion to the revenue of the part. A part whose
 *   revenue is not above zero draws no link, so its revenue counts in these
 *   nodes.
 * - An operating loss is a source that pays for the expenses.
 * - An operating income above the gross profit takes the rest from a source
 *   "Other operating income".
 * - In these two cases, the cost of revenue draws on top, so its band does not
 *   cross the source.
 * - Without a cost of revenue, or with one that is not below the revenue,
 *   "Costs and expenses" holds everything between revenue and operating income.
 * - The operating expenses split into R&D, SG&A, and the rest, by
 *   {@link expenseLinks}.
 * - Without an operating income, the flow ends at the gross profit, or at the
 *   revenue when the cost of revenue is missing too.
 * - The operating income pays the income tax and the other expenses, and the
 *   rest is the net income. Other income, such as interest, and a tax benefit
 *   are sources. A net loss is a source that pays for what is left.
 * - Other income is the net income plus the tax less the operating income, so
 *   it holds every line between them. When those lines hold more than the
 *   income before tax does, such as discontinued operations, the name of the
 *   node adds "and items". Without a tax, one node holds the tax too.
 *
 * With `compact`, the revenue flows into the operating expenses and the
 * operating income directly, and no node names the gross profit between them.
 */
export function segmentFlow(
	parts: readonly FlowPart[],
	total: FlowTotal,
	compact = false,
): Flow {
	const cost = node(
		"cost",
		hasGrossProfit(total) ? "Cost of revenue" : COSTS_NAME,
	);
	const isFed = isFedFromBelow(total);
	const [taxBenefit, otherIncome, netIncome, tax, otherExpenses, netLoss] =
		netNodes(total);
	// Under an operating income, the net loss pays for ends that draw above those of the expenses.
	const isLossAbove = (total.operatingIncome ?? 0) >= 0;
	return buildFlow(
		// Within a column, the nodes draw in this order. No two links cross.
		[
			...parts,
			node("revenue", total.name),
			node(
				"balance",
				drawnSum(parts) < total.revenue ? UNASSIGNED_NAME : BALANCE_NAME,
			),
			...(isFed ? [cost] : []),
			node("grossProfit", "Gross profit"),
			taxBenefit,
			otherIncome,
			node("operatingIncome", "Operating income"),
			node("otherOperatingIncome", "Other operating income"),
			...(isLossAbove ? [netLoss] : []),
			node("expenses", "Operating expenses"),
			...(isFed ? [] : [cost]),
			node("operatingLoss", "Operating loss"),
			netIncome,
			tax,
			otherExpenses,
			...(isLossAbove ? [] : [netLoss]),
			node("research", "R&D"),
			node("admin", "SG&A"),
			node(
				"otherOperatingExpenses",
				total.sellingGeneralAdmin === null
					? "SG&A and other"
					: "Other operating expenses",
			),
		],
		[
			...partLinks(parts, total.revenue),
			...incomeLinks(total, compact),
			...netLinks(total),
			...expenseLinks(total),
		],
	);
}

/** Whether a source at the bottom of the chart feeds the result: an operating loss, or other operating income. */
function isFedFromBelow(total: FlowTotal): boolean {
	const income = total.operatingIncome ?? 0;
	const grossProfit = total.revenue - (total.costOfRevenue ?? 0);
	return income < 0 || (hasGrossProfit(total) && income > grossProfit);
}

/** The name of the one node that holds the cost of revenue and the operating expenses. */
const COSTS_NAME = "Costs and expenses";

/** Returns the links from the revenue to the operating income or the operating loss. */
function incomeLinks(total: FlowTotal, compact: boolean): FlowLink[] {
	const { revenue, costOfRevenue, operatingIncome } = total;
	if (!hasGrossProfit(total)) {
		return operatingIncome === null
			? []
			: resultLinks("revenue", "cost", revenue, operatingIncome);
	}
	const cost = costOfRevenue ?? 0;
	const grossProfit = revenue - cost;
	const toCost = link("revenue", "cost", cost);
	if (compact && operatingIncome !== null) {
		return [
			...resultLinks("revenue", "expenses", grossProfit, operatingIncome),
			toCost,
		];
	}
	return [
		link("revenue", "grossProfit", grossProfit),
		toCost,
		...(operatingIncome === null
			? []
			: resultLinks("grossProfit", "expenses", grossProfit, operatingIncome)),
	];
}

/** Splits `amount`, which leaves the node `from`, into the costs `costs` and the operating income. */
function resultLinks(
	from: "revenue" | "grossProfit",
	costs: "cost" | "expenses",
	amount: number,
	operatingIncome: number,
): FlowLink[] {
	return [
		link(from, "operatingIncome", Math.min(operatingIncome, amount)),
		link("otherOperatingIncome", "operatingIncome", operatingIncome - amount),
		link(from, costs, amount - Math.max(operatingIncome, 0)),
		link("operatingLoss", costs, -operatingIncome, "operatingLoss"),
	];
}

/**
 * Splits the operating expenses into R&D, SG&A, and the rest. Without an SG&A,
 * the rest holds it, and its name says so. The expenses stay whole when the
 * file holds neither line. They also stay whole when a line is negative, or
 * when both lines hold more than the expenses, because no split then adds up.
 */
function expenseLinks(total: FlowTotal): FlowLink[] {
	const { revenue, operatingIncome } = total;
	const lines = [total.researchDevelopment, total.sellingGeneralAdmin];
	if (
		!hasGrossProfit(total) ||
		operatingIncome === null ||
		lines.every((line) => line === null)
	) {
		return [];
	}
	const [research, admin] = lines.map((line) => line ?? 0);
	const expenses = revenue - (total.costOfRevenue ?? 0) - operatingIncome;
	const rest = expenses - research - admin;
	if (research < 0 || admin < 0 || isGap(-rest, revenue)) return [];
	return [
		link("expenses", "research", research),
		link("expenses", "admin", admin),
		link("expenses", "otherOperatingExpenses", isGap(rest, revenue) ? rest : 0),
	];
}

/** `true` when the file holds a cost of revenue that leaves a gross profit. */
function hasGrossProfit({ revenue, costOfRevenue }: FlowTotal): boolean {
	return (
		costOfRevenue !== null && costOfRevenue >= 0 && costOfRevenue < revenue
	);
}

/**
 * Returns card 3.5 for `axis` in the fiscal year that ends on `endsOn`, or in
 * the latest year with a revenue when `endsOn` is `null` or no such year. The
 * parts and their colors are those of card 3.1, with two exceptions. A segment
 * with no revenue in any year takes no part in the fold into "Other", and
 * "Other" sums the folded segments that hold a revenue in the year. A year that
 * this fold leaves with fewer than two parts folds on its own, and its parts
 * take the colors in their own order. On the `subsegment` axis, `parent` names
 * the business segment, and the parts flow into its revenue. A year with fewer
 * than two parts, or without the revenue they add up to, gives the reason in
 * place of a flow. The result is `null` when no part holds a revenue in any
 * year.
 *
 * Without a `parent`, the flow of a bank or an insurer after the revenue is that of
 * {@link industryFlow}, and `compact` changes nothing.
 */
export function segmentFlowCard(
	file: CompanyFile,
	axis: SegmentAxis,
	parent: Nullable<string>,
	endsOn: Nullable<string>,
	compact = false,
): SegmentFlowCard | null {
	const history = revenueOnly(partsOf(file.segments, parent));
	const window = segmentWindow(history, axis) ?? { from: 0, to: 0 };
	const parts = segmentParts(history, axis, window);
	const years = history.fiscalYears
		.slice(window.from, window.to)
		.map((period, index) => ({ period, index }))
		.filter(({ index }) =>
			parts.some(({ revenue }) => (revenue[index] ?? null) !== null),
		)
		.reverse();
	const year = years.find(({ period }) => period.endsOn === endsOn) ?? years[0];
	if (year === undefined) return null;
	const { period, index } = year;
	const folded = partsIn(parts, index);
	const at = window.from + index;
	const flowParts =
		sourceCount(folded) < 2
			? partsIn(
					segmentParts(revenueOnly(history, at), axis, {
						from: at,
						to: at + 1,
					}),
					0,
				)
			: folded;
	const total = totalOf(file, parent, period);
	const industry =
		parent === null && hasRevenueSources(file)
			? industryTotalOf(file, period)
			: null;
	const noun = ENTRY_NOUN[axis];
	const currency = file.company.currency;
	return {
		title: `Revenue Flow by ${noun}`,
		caption: `${period.label} · ${currency}`,
		label: `Revenue flow by ${noun.toLowerCase()}, ${period.label}`,
		years: years.map((one) => one.period),
		year: toChartPeriod(period),
		whole: total?.revenue ?? 0,
		wholeName: "revenue",
		content: contentOf(flowParts),
	};

	function contentOf(drawn: readonly FlowPart[]): SegmentFlowCard["content"] {
		const count = sourceCount(drawn);
		if (count < 2) {
			return {
				kind: "empty",
				reason: [
					`The company file holds revenue of ${count === 0 ? "no" : "one"} ${noun.toLowerCase()} in ${period.label}. This chart needs two or more.`,
					...(parent === null && total !== null
						? otherViews(file, axis, period)
						: []),
				].join(" "),
			};
		}
		if (total === null) {
			return {
				kind: "empty",
				reason: `The company file holds no revenue above zero for ${parent === null ? "the company" : "this segment"} in ${period.label}.`,
			};
		}
		const sum = drawnSum(drawn);
		const format = amountFormat(currency);
		const missing = total.revenue - sum;
		const notes = [
			...(isGap(missing, total.revenue)
				? [
						`The ${noun.toLowerCase()}s with a revenue above zero add up to ${format(missing)} less than the revenue of ${format(total.revenue)}. "${UNASSIGNED_NAME}" holds the difference. The file can miss a ${noun.toLowerCase()} in this year, the company can book this revenue outside its ${noun.toLowerCase()}s, or the amounts are rounded.`,
					]
				: []),
			...(isGap(-missing, total.revenue)
				? [
						`The ${noun.toLowerCase()}s with a revenue above zero add up to ${format(-missing)} more than the revenue of ${format(total.revenue)}. "${BALANCE_NAME}" takes the difference from each in proportion to its revenue. The difference comes from ${noun.toLowerCase()}s that overlap, sales between them, amounts that the company books outside them, or rounding.`,
					]
				: []),
			...(industry?.note === undefined ? [] : [industry.note]),
		];
		return {
			kind: "flow",
			flow:
				industry === null
					? segmentFlow(drawn, total, compact)
					: industryFlow(segmentsLeft(drawn, industry.revenue), industry),
			...(notes.length > 0 && { note: notes.join(" ") }),
		};
	}
}

/**
 * Keeps the segments with a revenue above zero in the fiscal year at `year`.
 * Without `year`, it keeps those with a revenue in at least one year. It drops
 * the operating incomes, because the fold gives "Other" no revenue when a
 * folded segment holds only an operating income.
 */
function revenueOnly(history: SegmentsHistory, year?: number): SegmentsHistory {
	return {
		...history,
		segments: history.segments
			.filter(({ revenue }) =>
				year === undefined
					? revenue.some((value) => value !== null)
					: (revenue[year] ?? 0) > 0,
			)
			.map((segment) => ({
				...segment,
				operatingIncome: segment.operatingIncome.map(() => null),
			})),
	};
}

/** Returns the parts with their revenue at `index`, in the color of their position. */
function partsIn(parts: readonly SegmentPart[], index: number): FlowPart[] {
	return parts.map(({ key, name, revenue }, position) => ({
		key,
		name,
		revenue: revenue[index] ?? null,
		color: seriesColor(position),
	}));
}

/** Counts the parts that draw a source, those with a revenue above zero. */
function sourceCount(parts: readonly FlowPart[]): number {
	return parts.filter(({ revenue }) => (revenue ?? 0) > 0).length;
}

/**
 * Returns the revenue that the parts add up to and the lines after it, or
 * `null` when the revenue is missing or not above zero. When the cost of
 * revenue and the gross profit of the file do not add up to the revenue, no
 * flow holds both, so the cost is `null`.
 */
export function totalOf(
	file: CompanyFile,
	parent: Nullable<string>,
	{ endsOn }: FiscalPeriod,
): FlowTotal | null {
	const { annual } = file.financials;
	const at = (
		parent === null ? annual.periods : file.segments.fiscalYears
	).findIndex((period) => period.endsOn === endsOn);
	const segment = file.segments.segments.find(
		({ axis, member }) => axis === "business" && member === parent,
	);
	const line = (concept: string) => annual.line(concept)[at] ?? null;
	const revenue =
		parent === null ? line("Revenue") : (segment?.revenue[at] ?? null);
	if (revenue === null || revenue <= 0) return null;
	if (parent !== null) {
		return {
			name: segment?.name ?? parent,
			revenue,
			costOfRevenue: null,
			researchDevelopment: null,
			sellingGeneralAdmin: null,
			operatingIncome: segment?.operatingIncome[at] ?? null,
			incomeTax: null,
			pretaxIncome: null,
			netIncome: null,
		};
	}
	const grossProfit = line("GrossProfit");
	const cost = line("CostOfRevenue");
	const agree =
		cost === null ||
		grossProfit === null ||
		Math.abs(revenue - cost - grossProfit) <= revenue * MAX_ROUNDING_SHARE;
	return {
		name: "Total revenue",
		revenue,
		costOfRevenue: !agree
			? null
			: grossProfit === null
				? cost
				: revenue - grossProfit,
		researchDevelopment: line("ResearchDevelopment"),
		sellingGeneralAdmin: line("SellingGeneralAdmin"),
		operatingIncome: line("OperatingIncome"),
		incomeTax: line("IncomeTaxExpense"),
		pretaxIncome: line("PretaxIncome"),
		netIncome: line("NetIncome"),
	};
}

/** Returns a sentence that names the other views with a flow in `period`, or nothing when none has one. */
function otherViews(
	file: CompanyFile,
	axis: SegmentAxis,
	{ endsOn }: FiscalPeriod,
): string[] {
	const at = file.segments.fiscalYears.findIndex(
		(period) => period.endsOn === endsOn,
	);
	const { segments } = partsOf(file.segments, null);
	const views = segmentAxes(file.segments).filter(
		(other) =>
			other !== axis &&
			segments.filter(
				(segment) => segment.axis === other && (segment.revenue[at] ?? 0) > 0,
			).length > 1,
	);
	if (views.length === 0) return [];
	const names = views.map((view) => `"${AXIS_LABELS[view]}"`).join(" or ");
	return [`Press ${names} above to see the revenue split.`];
}
